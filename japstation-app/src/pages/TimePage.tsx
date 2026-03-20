import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Users, BarChart3, ChevronRight, X, CheckCircle2, FolderKanban, MessageSquare, Calendar, TrendingUp, Clock, Cake, Building2, Smile } from 'lucide-react';
import clsx from 'clsx';
import { useAuthGuard } from '@/hooks/useAuthGuard';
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

const CARGOS = [
  'Todas',
  'Head',
  'COO',
  'Desenvolvedor Senior',
  'Desenvolvedor Pleno',
  'Desenvolvedor Junior',
  'Desenvolvedor Trainee',
  'Suporte',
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

function roleToCargo(role: string): string {
  const roleUpper = role.toUpperCase();
  if (roleUpper === 'GERENTE' || roleUpper === 'HEAD') return 'Head';
  if (roleUpper === 'COO' || roleUpper === 'ADMIN') return 'COO';
  if (roleUpper.includes('SENIOR') || roleUpper === 'SENIOR') return 'Desenvolvedor Senior';
  if (roleUpper.includes('PLENO') || roleUpper === 'PLENO') return 'Desenvolvedor Pleno';
  if (roleUpper.includes('JUNIOR') || roleUpper === 'JUNIOR') return 'Desenvolvedor Junior';
  if (roleUpper.includes('TRAINEE') || roleUpper === 'TRAINEE') return 'Desenvolvedor Trainee';
  if (roleUpper === 'SUPORTE' || roleUpper === 'SUPPORT') return 'Suporte';
  if (roleUpper === 'MEMBRO' || roleUpper === 'VISUALIZADOR') return 'Desenvolvedor Pleno'; // padrão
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
  const { user } = useAuthGuard();
  const [searchParams] = useSearchParams();
  const view = searchParams.get('view');
  const [tab, setTab] = useState<'visao' | 'carga'>(view === 'carga' ? 'carga' : 'visao');
  const [cargoFilter, setCargoFilter] = useState<string>('Todas');
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [workload, setWorkload] = useState<WorkloadItem[]>([]);
  const [workloadPeriod, setWorkloadPeriod] = useState<'week' | '2weeks' | 'month'>('week');
  const [loadingVisao, setLoadingVisao] = useState(true);
  const [loadingCarga, setLoadingCarga] = useState(false);
  const [modalUserId, setModalUserId] = useState<string | null>(null);
  const [modalMember, setModalMember] = useState<TeamMember | null>(null);
  const [modalTasks, setModalTasks] = useState<MemberTaskItem[]>([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [memberStatus, setMemberStatus] = useState<Record<string, string>>({});
  
  const canEditStatus = modalUserId && user?.id && (modalUserId === user.id || modalUserId === 'u1'); // Permitir edição do próprio perfil
  
  // Função para calcular tempo de empresa
  const calculateTimeAtCompany = (startDate: string): string => {
    const start = new Date(startDate);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - start.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 30) {
      return `${diffDays} ${diffDays === 1 ? 'dia' : 'dias'}`;
    } else if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return `${months} ${months === 1 ? 'mês' : 'meses'}`;
    } else {
      const years = Math.floor(diffDays / 365);
      const remainingMonths = Math.floor((diffDays % 365) / 30);
      if (remainingMonths === 0) {
        return `${years} ${years === 1 ? 'ano' : 'anos'}`;
      }
      return `${years} ${years === 1 ? 'ano' : 'anos'} e ${remainingMonths} ${remainingMonths === 1 ? 'mês' : 'meses'}`;
    }
  };
  
  // Dados mock para informações pessoais
  const getMemberPersonalInfo = (userId: string) => {
    const mockData: Record<string, {
      dataAniversario: string;
      dataInicioEmpresa: string;
      statusInicial: string;
    }> = {
      u1: {
        dataAniversario: '1985-03-15',
        dataInicioEmpresa: '2023-06-01',
        statusInicial: 'Focado em entregar resultados de qualidade!',
      },
      u2: {
        dataAniversario: '1992-07-22',
        dataInicioEmpresa: '2024-06-15',
        statusInicial: 'Aprendendo muito e me sentindo produtiva!',
      },
      u3: {
        dataAniversario: '1988-11-08',
        dataInicioEmpresa: '2023-01-10',
        statusInicial: 'Bem ocupado, mas no controle!',
      },
      u4: {
        dataAniversario: '1995-04-30',
        dataInicioEmpresa: '2024-08-01',
        statusInicial: 'Tudo fluindo bem!',
      },
      u5: {
        dataAniversario: '1990-09-12',
        dataInicioEmpresa: '2023-03-20',
        statusInicial: 'Muitos projetos, mas animado!',
      },
    };
    return mockData[userId] || {
      dataAniversario: '',
      dataInicioEmpresa: '',
      statusInicial: '',
    };
  };
  
  // Dados mock para métricas completas
  const getMemberMetrics = (userId: string) => {
    const mockData: Record<string, {
      projetos: Array<{ id: string; nome: string; status: string }>;
      tarefasConcluidas: number;
      tarefasAbertas: number;
      tarefasAtrasadas: number;
      notasFeitas: number;
      complexidadeMedia: number;
    }> = {
      u1: {
        projetos: [
          { id: 'p1', nome: 'API de Pagamentos', status: 'EM_ANDAMENTO' },
          { id: 'p2', nome: 'Portal do Cliente', status: 'EM_ANDAMENTO' },
          { id: 'p3', nome: 'App Mobile V2', status: 'PLANEJAMENTO' },
        ],
        tarefasConcluidas: 24,
        tarefasAbertas: 5,
        tarefasAtrasadas: 1,
        notasFeitas: 12,
        complexidadeMedia: 3.5,
      },
      u2: {
        projetos: [
          { id: 'p2', nome: 'Portal do Cliente', status: 'EM_ANDAMENTO' },
          { id: 'p4', nome: 'Dashboard Executivo', status: 'EM_ANDAMENTO' },
        ],
        tarefasConcluidas: 15,
        tarefasAbertas: 2,
        tarefasAtrasadas: 0,
        notasFeitas: 8,
        complexidadeMedia: 2.0,
      },
      u3: {
        projetos: [
          { id: 'p1', nome: 'API de Pagamentos', status: 'EM_ANDAMENTO' },
          { id: 'p3', nome: 'App Mobile V2', status: 'EM_ANDAMENTO' },
        ],
        tarefasConcluidas: 18,
        tarefasAbertas: 6,
        tarefasAtrasadas: 2,
        notasFeitas: 10,
        complexidadeMedia: 4.2,
      },
      u4: {
        projetos: [
          { id: 'p2', nome: 'Portal do Cliente', status: 'EM_ANDAMENTO' },
        ],
        tarefasConcluidas: 12,
        tarefasAbertas: 4,
        tarefasAtrasadas: 0,
        notasFeitas: 6,
        complexidadeMedia: 3.0,
      },
      u5: {
        projetos: [
          { id: 'p1', nome: 'API de Pagamentos', status: 'EM_ANDAMENTO' },
          { id: 'p3', nome: 'App Mobile V2', status: 'EM_ANDAMENTO' },
          { id: 'p4', nome: 'Dashboard Executivo', status: 'PLANEJAMENTO' },
        ],
        tarefasConcluidas: 20,
        tarefasAbertas: 8,
        tarefasAtrasadas: 3,
        notasFeitas: 15,
        complexidadeMedia: 4.5,
      },
    };
    return mockData[userId] || {
      projetos: [],
      tarefasConcluidas: 0,
      tarefasAbertas: 0,
      tarefasAtrasadas: 0,
      notasFeitas: 0,
      complexidadeMedia: 0,
    };
  };

  const getMockMembers = (): TeamMember[] => [
    { id: 'u1', name: 'Administrador JAPHub', email: 'admin@japura.com.br', activeTasks: 5, projectCount: 3, role: 'GERENTE', especialidadePrincipal: 'PM', especialidadesSecundarias: ['Backend'] },
    { id: 'u2', name: 'Maria Silva', email: 'maria@empresa.com', activeTasks: 2, projectCount: 2, role: 'MEMBRO', especialidadePrincipal: 'Frontend', especialidadesSecundarias: ['UI/UX'] },
    { id: 'u3', name: 'João Santos', email: 'joao@empresa.com', activeTasks: 6, projectCount: 2, role: 'MEMBRO', especialidadePrincipal: 'Backend', especialidadesSecundarias: ['DevOps'] },
    { id: 'u4', name: 'Ana Costa', email: 'ana@empresa.com', activeTasks: 4, projectCount: 1, role: 'MEMBRO', especialidadePrincipal: 'QA', especialidadesSecundarias: [] },
    { id: 'u5', name: 'Pedro Lima', email: 'pedro@empresa.com', activeTasks: 8, projectCount: 3, role: 'MEMBRO', especialidadePrincipal: 'Frontend', especialidadesSecundarias: ['UI/UX'] },
  ];

  const getMockWorkload = (): WorkloadItem[] => [
    { userId: 'u1', name: 'Administrador JAPHub', totalTarefas: 5, totalProjetos: 3, complexidadeMedia: 3.5, percentual: 95, status: 'PARCIALMENTE_OCUPADO' },
    { userId: 'u2', name: 'Maria Silva', totalTarefas: 2, totalProjetos: 2, complexidadeMedia: 2.0, percentual: 45, status: 'DISPONIVEL' },
    { userId: 'u3', name: 'João Santos', totalTarefas: 6, totalProjetos: 2, complexidadeMedia: 4.2, percentual: 110, status: 'SOBRECARREGADO' },
    { userId: 'u4', name: 'Ana Costa', totalTarefas: 4, totalProjetos: 1, complexidadeMedia: 3.0, percentual: 80, status: 'PARCIALMENTE_OCUPADO' },
    { userId: 'u5', name: 'Pedro Lima', totalTarefas: 8, totalProjetos: 3, complexidadeMedia: 4.5, percentual: 105, status: 'SOBRECARREGADO' },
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
    // Filtro por cargo
    if (cargoFilter !== 'Todas') {
      const cargo = roleToCargo(m.role);
      if (cargo !== cargoFilter) return false;
    }
    
    return true;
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

  const openModal = (userId: string) => {
    const member = members.find(m => m.id === userId);
    setModalUserId(userId);
    setModalMember(member || null);
    setModalLoading(true);
    teamService.getMemberTasks(userId).then((res) => {
      const data = (res.data as { data?: MemberTaskItem[] })?.data ?? [];
      setModalTasks(data);
    }).catch(() => setModalTasks(getMockMemberTasks(userId))).finally(() => setModalLoading(false));
  };

  const tasksByProject = modalTasks.reduce<Record<string, MemberTaskItem[]>>((acc, t) => {
    const key = t.projetoId;
    if (!acc[key]) acc[key] = [];
    acc[key].push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="bg-white rounded-2xl shadow-card-strong border border-zinc-300 p-6 min-h-[320px]">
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

        <p className="text-sm text-japhub-section-label mb-6">
          Especialidade principal e secundárias. Ocupação baseada em quantidade de tarefas, projetos e nível de complexidade. Disponível (até 70%), Parcialmente ocupado (70–100%), Sobrecarregado (&gt;100%).
        </p>

        {tab === 'visao' && (
          <>
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-japhub-text mb-2">Filtrar por cargo</h3>
              <div className="flex flex-wrap gap-2">
                {CARGOS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={(ev) => { ev.preventDefault(); setCargoFilter(c); }}
                    className={clsx(
                      'inline-flex items-center justify-center min-w-[3rem] px-3 py-2 rounded-xl text-xs font-medium transition-all border shadow-sm',
                      cargoFilter === c
                        ? 'ring-2 ring-japhub-text ring-offset-1 border-zinc-600 bg-japhub-text text-white'
                        : c === 'Todas'
                          ? 'bg-zinc-200 text-zinc-800 border-zinc-300 hover:bg-zinc-300'
                          : 'bg-zinc-100 text-zinc-700 border border-zinc-300 hover:bg-zinc-200'
                    )}
                  >
                    <span>{c}</span>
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
                      onClick={() => openModal(m.id)}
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
                    const pct = Math.min(100, w.percentual);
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
                        <span className="text-sm text-zinc-600 whitespace-nowrap">
                          {w.totalTarefas} tarefas · {w.totalProjetos} projetos · Complexidade {w.complexidadeMedia.toFixed(1)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="overflow-x-auto rounded-lg border border-zinc-300 shadow-sm">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-zinc-100 border-b border-zinc-300">
                        <th className="text-left py-3 px-4 font-semibold text-zinc-700">Membro</th>
                        <th className="text-right py-3 px-4 font-semibold text-zinc-700">Tarefas</th>
                        <th className="text-right py-3 px-4 font-semibold text-zinc-700">Projetos</th>
                        <th className="text-right py-3 px-4 font-semibold text-zinc-700">Complexidade</th>
                        <th className="text-right py-3 px-4 font-semibold text-zinc-700">%</th>
                        <th className="text-left py-3 px-4 font-semibold text-zinc-700">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {workload.map((w) => (
                        <tr key={w.userId} className="border-b border-zinc-200 hover:bg-zinc-50">
                          <td className="py-3 px-4 font-medium text-zinc-900">{w.name}</td>
                          <td className="py-3 px-4 text-right text-zinc-600">{w.totalTarefas}</td>
                          <td className="py-3 px-4 text-right text-zinc-600">{w.totalProjetos}</td>
                          <td className="py-3 px-4 text-right text-zinc-600">{w.complexidadeMedia.toFixed(1)}</td>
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

      {/* Modal centralizado: perfil completo do membro */}
      {modalUserId !== null && modalMember && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setModalUserId(null)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-zinc-200">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm"
                  style={{ backgroundColor: hashToColor(modalMember.name) }}
                >
                  {modalMember.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-zinc-900">{modalMember.name}</h2>
                  <p className="text-xs text-zinc-600">{modalMember.email}</p>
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
                className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500 transition-colors"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4">
              {modalLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-24 rounded-lg" />
                  ))}
                </div>
              ) : (
                <>
                  {(() => {
                    const metrics = getMemberMetrics(modalUserId);
                    const personalInfo = getMemberPersonalInfo(modalUserId);
                    const currentStatus = memberStatus[modalUserId] || personalInfo.statusInicial;
                    const tempoEmpresa = personalInfo.dataInicioEmpresa 
                      ? calculateTimeAtCompany(personalInfo.dataInicioEmpresa)
                      : null;
                    
                    return (
                      <>
                        {/* Informações pessoais */}
                        <div className="mb-4 space-y-3">
                          <div className="flex items-center gap-4 text-xs text-zinc-600">
                            {personalInfo.dataAniversario && (
                              <div className="flex items-center gap-1.5">
                                <Cake className="w-3.5 h-3.5" />
                                <span>
                                  Aniversário: {new Date(personalInfo.dataAniversario + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                                </span>
                              </div>
                            )}
                            {tempoEmpresa && (
                              <div className="flex items-center gap-1.5">
                                <Building2 className="w-3.5 h-3.5" />
                                <span>Tempo de empresa: {tempoEmpresa}</span>
                              </div>
                            )}
                          </div>
                          
                          <div className="bg-zinc-50 rounded-lg p-3 border border-zinc-200">
                            <div className="flex items-start gap-2">
                              <Smile className="w-4 h-4 text-purple-600 mt-0.5 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <label className="text-[10px] font-semibold text-zinc-700 uppercase tracking-wide mb-1 block">
                                  Status
                                </label>
                                {canEditStatus ? (
                                  <textarea
                                    value={currentStatus}
                                    onChange={(e) => setMemberStatus({ ...memberStatus, [modalUserId]: e.target.value })}
                                    placeholder="Como você está se sentindo?"
                                    className="w-full text-xs text-zinc-900 bg-transparent border-0 p-0 resize-none focus:outline-none focus:ring-0"
                                    rows={2}
                                  />
                                ) : (
                                  <p className="text-xs text-zinc-900">{currentStatus || 'Sem status definido'}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Métricas principais */}
                        <div className="grid grid-cols-3 gap-3 mb-4">
                          <div className="bg-zinc-50 rounded-lg p-3 border border-zinc-200">
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-[10px] font-semibold text-zinc-700 uppercase tracking-wide">Tarefas Concluídas</span>
                            </div>
                            <p className="text-xl font-bold text-zinc-900">{metrics.tarefasConcluidas}</p>
                          </div>
                          <div className="bg-zinc-50 rounded-lg p-3 border border-zinc-200">
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              <span className="text-[10px] font-semibold text-zinc-700 uppercase tracking-wide">Tarefas Abertas</span>
                            </div>
                            <p className="text-xl font-bold text-zinc-900">{metrics.tarefasAbertas}</p>
                          </div>
                          <div className="bg-zinc-50 rounded-lg p-3 border border-zinc-200">
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <MessageSquare className="w-3.5 h-3.5 text-purple-600" />
                              <span className="text-[10px] font-semibold text-zinc-700 uppercase tracking-wide">Notas Feitas</span>
                            </div>
                            <p className="text-xl font-bold text-zinc-900">{metrics.notasFeitas}</p>
                          </div>
                        </div>

                        {/* Projetos */}
                        <div className="mb-4">
                          <h3 className="text-sm font-semibold text-zinc-900 mb-2 flex items-center gap-1.5">
                            <FolderKanban className="w-4 h-4" />
                            Projetos ({metrics.projetos.length})
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {metrics.projetos.map((proj) => (
                              <Link
                                key={proj.id}
                                to={`/projetos/${proj.id}`}
                                className="block p-2.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300 transition-colors"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-medium text-zinc-900">{proj.nome}</span>
                                  <Badge variant={proj.status === 'EM_ANDAMENTO' ? 'warning' : 'default'} className="text-[10px] px-1.5 py-0.5">
                                    {proj.status}
                                  </Badge>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>

                        {/* Tarefas abertas */}
                        <div className="mb-4">
                          <h3 className="text-sm font-semibold text-zinc-900 mb-2 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" />
                            Tarefas Abertas ({modalTasks.length})
                          </h3>
                          {Object.keys(tasksByProject).length === 0 ? (
                            <p className="text-xs text-zinc-500">Nenhuma tarefa aberta.</p>
                          ) : (
                            <div className="space-y-2">
                              {Object.entries(tasksByProject).map(([projetoId, tasks]) => {
                                const proj = tasks[0]?.projeto;
                                const nome = proj?.nome ?? projetoId;
                                return (
                                  <div key={projetoId} className="border border-zinc-200 rounded-lg p-2.5">
                                    <Link
                                      to={`/projetos/${projetoId}`}
                                      className="text-xs font-semibold text-zinc-900 hover:underline flex items-center gap-1 mb-2"
                                    >
                                      {nome}
                                      <ChevronRight className="w-3 h-3" />
                                    </Link>
                                    <ul className="space-y-1.5">
                                      {tasks.map((t) => (
                                        <li key={t.id}>
                                          <Link
                                            to={`/projetos/${projetoId}`}
                                            className="block px-2 py-1.5 rounded border border-zinc-100 hover:bg-zinc-50 text-xs text-zinc-700"
                                          >
                                            {t.titulo}
                                            {t.milestone && (
                                              <span className="text-[10px] text-zinc-500 ml-1">· {t.milestone.nome}</span>
                                            )}
                                            {t.prazo && (
                                              <span className="text-[10px] text-zinc-500 ml-1">
                                                · Prazo: {new Date(t.prazo + 'T12:00:00').toLocaleDateString('pt-BR')}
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

                        {/* Estatísticas adicionais */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="bg-zinc-50 rounded-lg p-3 border border-zinc-200">
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                              <span className="text-[10px] font-semibold text-zinc-700 uppercase tracking-wide">Complexidade Média</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <ProgressBar
                                value={(metrics.complexidadeMedia / 5) * 100}
                                max={100}
                                showLabel={true}
                                variant={metrics.complexidadeMedia >= 4 ? 'danger' : metrics.complexidadeMedia >= 3 ? 'warning' : 'default'}
                              />
                              <span className="text-xs font-bold text-zinc-900">{metrics.complexidadeMedia.toFixed(1)}/5</span>
                            </div>
                          </div>
                          <div className="bg-zinc-50 rounded-lg p-3 border border-zinc-200">
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <Clock className="w-3.5 h-3.5 text-red-600" />
                              <span className="text-[10px] font-semibold text-zinc-700 uppercase tracking-wide">Tarefas Atrasadas</span>
                            </div>
                            <p className="text-xl font-bold text-zinc-900">{metrics.tarefasAtrasadas}</p>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
