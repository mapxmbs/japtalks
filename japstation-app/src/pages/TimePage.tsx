import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Users, BarChart3, ChevronRight, X, CheckCircle2, FolderKanban, MessageSquare, Calendar, TrendingUp, Clock, Cake, Building2, Smile } from 'lucide-react';
import clsx from 'clsx';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { teamService, type TeamMember, type WorkloadItem, type MemberTaskItem } from '@/services/team.service';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';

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
  const [workloadPeriod, setWorkloadPeriod] = useState<'week' | '2weeks' | 'month' | 'currentYear' | '2027' | '2028'>('week');
  const [loadingVisao, setLoadingVisao] = useState(true);
  const [loadingCarga, setLoadingCarga] = useState(false);
  const [modalUserId, setModalUserId] = useState<string | null>(null);
  const [modalMember, setModalMember] = useState<TeamMember | null>(null);
  const [modalTasks, setModalTasks] = useState<MemberTaskItem[]>([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [memberStatus, setMemberStatus] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  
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

  const loadWorkload = useCallback((period: 'week' | '2weeks' | 'month' | 'currentYear' | '2027' | '2028') => {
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

  const filteredMembers = useMemo(() => {
    // Na visão geral, sempre mostrar todos os membros (filtro de cargo foi removido)
    return members.filter((m) => {
      // Filtro por busca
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

  const filterOptions = TABS.map(t => ({ 
    id: t.id, 
    label: t.label,
    icon: t.icon
  }));

  const cargoFilterOptions = CARGOS.map(c => ({
    id: c,
    label: c,
  }));

  const periodFilterOptions = [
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
                    onClick={() => setWorkloadPeriod(p.id as 'week' | '2weeks' | 'month' | 'currentYear' | '2027' | '2028')}
                    className={clsx(
                      'flex-shrink-0 h-10 inline-flex items-center gap-2 px-3 rounded-lg',
                      'text-sm font-medium transition-all duration-200',
                      isActive
                        ? clsx('bg-[#1C1C1C]', DesignTokens.text.white, 'shadow-md')
                        : clsx('bg-white border border-zinc-200', DesignTokens.text.primary, 'shadow-sm hover:shadow-md')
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

        <p className={clsx(DesignTokens.typography.bodySecondary, 'mb-6')}>
          Especialidade principal e secundárias. Ocupação baseada em quantidade de tarefas, projetos e nível de complexidade. Disponível (até 70%), Parcialmente ocupado (70–100%), Sobrecarregado (&gt;100%).
        </p>

        {tab === 'visao' && (
          <>

            {loadingVisao ? (
              <div className={clsx('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3', DesignTokens.spacing.gap)}>
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} className={clsx('h-44', DesignTokens.border.radius, DesignTokens.bg.tertiary)} />
                ))}
              </div>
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
                      <div className={clsx('flex items-start gap-3')}>
                        <div
                          className={clsx('w-12 h-12 rounded-full flex items-center justify-center', DesignTokens.text.white, 'font-semibold text-lg flex-shrink-0')}
                          style={{ backgroundColor: hashToColor(m.name) }}
                        >
                          {m.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={clsx('font-medium', DesignTokens.text.primary, 'truncate')}>{m.name}</p>
                          <p className={clsx(DesignTokens.typography.cardSubtitle)}>{m.role}</p>
                          <div className={clsx('flex flex-wrap gap-1 mt-2')}>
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
              <div className={clsx('space-y-3 min-h-[200px]')}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className={clsx('h-12', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)} />
                ))}
              </div>
            ) : workload.length === 0 ? (
              <div className={clsx('py-12 text-center', DesignTokens.border.radius, DesignTokens.bg.tertiary)}>
                <p className={clsx(DesignTokens.text.secondary, 'font-medium')}>Nenhum dado de carga para o período.</p>
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>Selecione outro período ou tente novamente.</p>
              </div>
            ) : (
              <>
                <div className={clsx('space-y-3 mb-8')}>
                  {workload.map((w) => {
                    const pct = Math.min(100, w.percentual);
                    return (
                      <div key={w.userId} className="flex items-center gap-4">
                        <div className={clsx('w-8 h-8 rounded-full', DesignTokens.bg.tertiary, 'flex items-center justify-center text-sm font-medium', DesignTokens.text.secondary, 'flex-shrink-0')}>
                          {w.name.slice(0, 2).toUpperCase()}
                        </div>
                        <span className={clsx('w-32', DesignTokens.typography.body, 'font-medium truncate')}>{w.name}</span>
                        <div className="flex-1 h-6 rounded-full bg-zinc-200 overflow-hidden">
                          <div
                            className={clsx('h-full rounded-full', pct > 100 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500')}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <span className={clsx(DesignTokens.typography.bodySecondary, 'whitespace-nowrap')}>
                          {w.totalTarefas} tarefas · {w.totalProjetos} projetos · Complexidade {w.complexidadeMedia.toFixed(1)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className={clsx('overflow-x-auto', DesignTokens.border.radiusSmall, 'border-0 bg-white', 'shadow-sm')}>
                  <table className={clsx('w-full', DesignTokens.typography.bodySmall)}>
                    <thead>
                      <tr className={clsx(DesignTokens.bg.tertiary, 'border-0')}>
                        <th className={clsx('text-left py-3 px-4 font-semibold', DesignTokens.text.secondary)}>Membro</th>
                        <th className={clsx('text-right py-3 px-4 font-semibold', DesignTokens.text.secondary)}>Tarefas</th>
                        <th className={clsx('text-right py-3 px-4 font-semibold', DesignTokens.text.secondary)}>Projetos</th>
                        <th className={clsx('text-right py-3 px-4 font-semibold', DesignTokens.text.secondary)}>Complexidade</th>
                        <th className={clsx('text-right py-3 px-4 font-semibold', DesignTokens.text.secondary)}>%</th>
                        <th className={clsx('text-left py-3 px-4 font-semibold', DesignTokens.text.secondary)}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {workload.map((w) => (
                        <tr key={w.userId} className={clsx('border-0 hover:bg-zinc-50/80')}>
                          <td className={clsx('py-3 px-4 font-medium', DesignTokens.text.primary)}>{w.name}</td>
                          <td className={clsx('py-3 px-4 text-right', DesignTokens.text.secondary)}>{w.totalTarefas}</td>
                          <td className={clsx('py-3 px-4 text-right', DesignTokens.text.secondary)}>{w.totalProjetos}</td>
                          <td className={clsx('py-3 px-4 text-right', DesignTokens.text.secondary)}>{w.complexidadeMedia.toFixed(1)}</td>
                          <td className={clsx('py-3 px-4 text-right', DesignTokens.text.secondary)}>{w.percentual}%</td>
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
          className={DesignTokens.modal.overlay}
          onClick={() => setModalUserId(null)}
        >
          <div
            className={clsx(DesignTokens.modal.container, 'max-w-3xl')}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className={clsx('flex items-center justify-between', DesignTokens.modal.header)}>
              <div className={clsx('flex items-center gap-3')}>
                <div
                  className={clsx('w-10 h-10 rounded-full flex items-center justify-center', DesignTokens.text.white, 'font-semibold text-sm')}
                  style={{ backgroundColor: hashToColor(modalMember.name) }}
                >
                  {modalMember.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h2 className={DesignTokens.typography.sectionTitle}>{modalMember.name}</h2>
                  <p className={DesignTokens.typography.cardSubtitle}>{modalMember.email}</p>
                  <div className={clsx('flex items-center gap-1.5 mt-1')}>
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

            {/* Content */}
            <div className={clsx('flex-1 overflow-y-auto', DesignTokens.card.paddingSmall)}>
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
                        <div className={clsx('mb-4 space-y-3')}>
                          <div className={clsx('flex items-center gap-4', DesignTokens.typography.bodySmall)}>
                            {personalInfo.dataAniversario && (
                              <div className={clsx('flex items-center gap-1.5')}>
                                <Cake className="w-3.5 h-3.5" />
                                <span>
                                  Aniversário: {new Date(personalInfo.dataAniversario + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                                </span>
                              </div>
                            )}
                            {tempoEmpresa && (
                              <div className={clsx('flex items-center gap-1.5')}>
                                <Building2 className="w-3.5 h-3.5" />
                                <span>Tempo de empresa: {tempoEmpresa}</span>
                              </div>
                            )}
                          </div>
                          
                          <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, DesignTokens.card.paddingSmall)}>
                            <div className={clsx('flex items-start gap-2')}>
                              <Smile className={clsx('w-4 h-4', DesignTokens.text.success, 'mt-0.5 flex-shrink-0')} />
                              <div className="flex-1 min-w-0">
                                <label className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-1 block')}>
                                  Status
                                </label>
                                {canEditStatus ? (
                                  <textarea
                                    value={currentStatus}
                                    onChange={(e) => setMemberStatus({ ...memberStatus, [modalUserId]: e.target.value })}
                                    placeholder="Como você está se sentindo?"
                                    className={clsx('w-full', DesignTokens.typography.bodySmall, DesignTokens.text.primary, 'bg-transparent border-0 p-0 resize-none focus:outline-none focus:ring-0')}
                                    rows={2}
                                  />
                                ) : (
                                  <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.primary)}>{currentStatus || 'Sem status definido'}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Métricas principais */}
                        <div className={clsx('grid grid-cols-3 gap-3 mb-4')}>
                          <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, DesignTokens.card.paddingSmall)}>
                            <div className={clsx('flex items-center gap-1.5 mb-1.5')}>
                              <CheckCircle2 className={clsx('w-3.5 h-3.5', DesignTokens.text.success)} />
                              <span className={DesignTokens.typography.sectionSubtitle}>Tarefas Concluídas</span>
                            </div>
                            <p className={DesignTokens.typography.value}>{metrics.tarefasConcluidas}</p>
                          </div>
                          <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, DesignTokens.card.paddingSmall)}>
                            <div className={clsx('flex items-center gap-1.5 mb-1.5')}>
                              <Clock className={clsx('w-3.5 h-3.5', DesignTokens.text.warning)} />
                              <span className={DesignTokens.typography.sectionSubtitle}>Tarefas Abertas</span>
                            </div>
                            <p className={DesignTokens.typography.value}>{metrics.tarefasAbertas}</p>
                          </div>
                          <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, DesignTokens.card.paddingSmall)}>
                            <div className={clsx('flex items-center gap-1.5 mb-1.5')}>
                              <MessageSquare className={clsx('w-3.5 h-3.5', DesignTokens.text.secondary)} />
                              <span className={DesignTokens.typography.sectionSubtitle}>Notas Feitas</span>
                            </div>
                            <p className={DesignTokens.typography.value}>{metrics.notasFeitas}</p>
                          </div>
                        </div>

                        {/* Projetos */}
                        <div className="mb-4">
                          <h3 className={clsx(DesignTokens.typography.cardTitle, 'mb-2 flex items-center gap-1.5')}>
                            <FolderKanban className="w-5 h-5" />
                            Projetos ({metrics.projetos.length})
                          </h3>
                          <div className={clsx('grid grid-cols-1 md:grid-cols-2 gap-2')}>
                            {metrics.projetos.map((proj) => (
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
                                const proj = tasks[0]?.projeto;
                                const nome = proj?.nome ?? projetoId;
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
                                            {t.milestone && (
                                              <span className={clsx('text-[10px]', DesignTokens.text.tertiary, 'ml-1')}>· {t.milestone.nome}</span>
                                            )}
                                            {t.prazo && (
                                              <span className={clsx('text-[10px]', DesignTokens.text.tertiary, 'ml-1')}>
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
                        <div className={clsx('grid grid-cols-2 gap-3')}>
                          <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, DesignTokens.card.paddingSmall)}>
                            <div className={clsx('flex items-center gap-1.5 mb-1.5')}>
                              <TrendingUp className={clsx('w-3.5 h-3.5', DesignTokens.text.secondary)} />
                              <span className={DesignTokens.typography.sectionSubtitle}>Complexidade Média</span>
                            </div>
                            <div className={clsx('flex items-center gap-2')}>
                              <ProgressBar
                                value={(metrics.complexidadeMedia / 5) * 100}
                                max={100}
                                showLabel={true}
                                variant={metrics.complexidadeMedia >= 4 ? 'danger' : metrics.complexidadeMedia >= 3 ? 'warning' : 'default'}
                              />
                              <span className={clsx(DesignTokens.typography.bodySmall, 'font-bold')}>{metrics.complexidadeMedia.toFixed(1)}/5</span>
                            </div>
                          </div>
                          <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, DesignTokens.card.paddingSmall)}>
                            <div className={clsx('flex items-center gap-1.5 mb-1.5')}>
                              <Clock className={clsx('w-3.5 h-3.5', DesignTokens.text.error)} />
                              <span className={DesignTokens.typography.sectionSubtitle}>Tarefas Atrasadas</span>
                            </div>
                            <p className={DesignTokens.typography.value}>{metrics.tarefasAtrasadas}</p>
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
