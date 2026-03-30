import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useLocation, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import {
  Pencil,
  Trash2,
  ChevronDown,
  CheckSquare,
  CheckCircle,
  AlertCircle,
  Lock,
  History,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { projetosService, type JapActivityLogItem } from '@/services/projetos.service';
import type { JapProject, JapProjectStatus, JapProjectSaude } from '@/types/japstation';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Avatar } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Modal';
import { VisaoGeralTab } from '@/pages/projeto/tabs/VisaoGeralTab';
import { TarefasTab } from '@/pages/projeto/tabs/TarefasTab';
import { TimeTab } from '@/pages/projeto/tabs/TimeTab';
import { PapeisTab } from '@/pages/projeto/tabs/PapeisTab';
import { NotasTab } from '@/pages/projeto/tabs/NotasTab';
import { ArquivosTab } from '@/pages/projeto/tabs/ArquivosTab';
import { LogTab } from '@/pages/projeto/tabs/LogTab';
import { CamposCustomizadosTab } from '@/pages/projeto/tabs/CamposCustomizadosTab';
import { LoadingView } from '@/components/ui/LoadingView';
import { ModalNovoProjeto } from '@/components/projetos/ModalNovoProjeto';
import { ModalEditarProjeto } from '@/components/projetos/ModalEditarProjeto';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { isJapStationElevatedUser } from '@/utils/japstationRoles';
import { usePageMeta } from '@/context/PageMetaContext';
import { DesignTokens } from '@/constants/designTokens';
import { ProjetoEscopoSection } from '@/components/projeto/ProjetoEscopoSection';
import {
  getOverviewTaskSlices,
  isTaskPrazoAtrasado,
  JAPSTATION_TASKS_CHANGED_EVENT,
} from '@/utils/japstationProjectTasksStorage';

const STATUS_OPTIONS: JapProjectStatus[] = [
  'BACKLOG_IDEIAS',
  'ANALISE_MAPEAMENTO_DOR',
  'ARQUITETURA_SOLUCAO',
  'DESIGN_UX_PROTOTIPACAO',
  'PLANEJAMENTO_TECNICO',
  'DESENVOLVIMENTO',
  'AUTOMACOES_INTEGRACOES',
  'CODE_REVIEW',
  'TESTES',
  'DEPLOY',
  'MONITORAMENTO_MELHORIAS',
  'PAUSADO',
  'CANCELADO',
];

const STATUS_LABELS: Record<JapProjectStatus, string> = {
  BACKLOG_IDEIAS: 'Backlog de Ideias',
  ANALISE_MAPEAMENTO_DOR: 'Análise/Mapeamento da Dor',
  ARQUITETURA_SOLUCAO: 'Arquitetura da Solução',
  DESIGN_UX_PROTOTIPACAO: 'Design/UX/Prototipação',
  PLANEJAMENTO_TECNICO: 'Planejamento Técnico',
  DESENVOLVIMENTO: 'Desenvolvimento',
  AUTOMACOES_INTEGRACOES: 'Automações/Integrações',
  CODE_REVIEW: 'Code Review',
  TESTES: 'Testes',
  DEPLOY: 'Deploy',
  MONITORAMENTO_MELHORIAS: 'Monitoramento/Melhorias',
  PAUSADO: 'Pausado',
  CANCELADO: 'Cancelado',
};

const SAUDE_OPTIONS: { value: JapProjectSaude; label: string; color: string }[] = [
  { value: 'NO_TRILHO', label: 'No trilho', color: 'bg-emerald-500' },
  { value: 'ATENCAO', label: 'Atenção', color: 'bg-amber-500' },
  { value: 'EM_RISCO', label: 'Em risco', color: 'bg-red-500' },
];

/** Usuários com permissão total (admins) */
const ADMIN_USERS = ['helena', 'maira', 'admin', 'administrador'];
function isUserAdmin(user: { name?: string | null; email?: string | null; role?: string | null } | null): boolean {
  if (!user) return false;
  const name = (user.name ?? '').toLowerCase();
  const email = (user.email ?? '').toLowerCase();
  const role = (user.role ?? '').toLowerCase();
  return ADMIN_USERS.some((admin) => name.includes(admin) || email.includes(admin)) || role === 'admin';
}

/** Verificar se usuário é gerente */
function isUserGerente(user: { name?: string | null; email?: string | null; role?: string | null } | null): boolean {
  if (!user) return false;
  const name = (user.name ?? '').toLowerCase();
  const email = (user.email ?? '').toLowerCase();
  const role = (user.role ?? '').toLowerCase();
  const MANAGER_USERS = ['gerente', 'manager', 'pm', 'project manager'];
  return MANAGER_USERS.some((manager) => name.includes(manager) || email.includes(manager)) || role === 'gerente';
}

const TABS = [
  { path: '', label: 'Visão Geral' },
  { path: 'tarefas', label: 'Tarefas' },
  { path: 'time', label: 'Time' },
  { path: 'papeis', label: 'Papéis' },
  { path: 'notas', label: 'Notas' },
  { path: 'arquivos', label: 'Arquivos' },
  { path: 'campos-customizados', label: 'Campos' },
  { path: 'log', label: 'Log' },
];

export default function ProjetoDetalhe() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [project, setProject] = useState<JapProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteProjectDialog, setShowDeleteProjectDialog] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);
  const [showNovoModuloModal, setShowNovoModuloModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyTab, setHistoryTab] = useState<string>('');
  const [projectLogs, setProjectLogs] = useState<JapActivityLogItem[]>([]);
  const [saudeManual, setSaudeManual] = useState<JapProjectSaude | null>(null);
  const [macroOptions, setMacroOptions] = useState<{ id: string; nome: string; codigoInterno?: string }[]>([]);
  /** Força recálculo de métricas quando a aba Tarefas persiste no localStorage */
  const [overviewTasksTick, setOverviewTasksTick] = useState(0);
  const { user } = useAuthGuard();
  const pageMeta = usePageMeta();
  const isAdmin = isUserAdmin(user);
  const isGerente = isUserGerente(user);
  /** Admin ou Head (JWT) — alinhado ao backend para exclusão de projeto */
  const canDeleteProject = isJapStationElevatedUser(user);
  const isMembro = user?.id && (project?.membros ?? []).some((m) => m.userId === user.id);
  const canCreateModulo = Boolean(project && (isAdmin || isMembro));
  
  const isModulo = Boolean(project?.projetoPaiId ?? project?.projetoPai);

  // Verificar se o usuário é o PM (dono) do projeto
  const isPM = user?.id && project?.pmId === user.id;
  // Pode alterar saúde: PM do projeto, admin ou gerente
  const canChangeSaude = isPM || isAdmin || isGerente;

  useEffect(() => {
    const onTasksChanged = (e: Event) => {
      const ce = e as CustomEvent<{ projectId?: string }>;
      if (ce.detail?.projectId === id) {
        setOverviewTasksTick((n) => n + 1);
      }
    };
    window.addEventListener(JAPSTATION_TASKS_CHANGED_EVENT, onTasksChanged);
    return () => window.removeEventListener(JAPSTATION_TASKS_CHANGED_EVENT, onTasksChanged);
  }, [id]);

  // Calcular status de saúde automaticamente baseado em atrasos (usa tarefas locais + API)
  const calcularStatusSaude = useCallback((): JapProjectSaude => {
    if (!project) return 'NO_TRILHO';

    const tarefasSlices = getOverviewTaskSlices(project.id, project.tarefas ?? []);
    const totalTarefas = tarefasSlices.length;

    // Se não houver tarefas, considera "no trilho"
    if (totalTarefas === 0) return 'NO_TRILHO';

    const atrasadas = tarefasSlices.filter((t) => isTaskPrazoAtrasado(t.prazo, String(t.status))).length;
    
    // Calcular percentual de tarefas atrasadas
    const percentualAtrasadas = (atrasadas / totalTarefas) * 100;
    
    // Verificar se há milestones atrasados
    const milestones = project.milestones ?? [];
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const milestonesAtrasados = milestones.filter((m) => {
      if (!m.dataFim || m.status === 'CONCLUIDO') return false;
      const dataFim = new Date(m.dataFim);
      dataFim.setHours(0, 0, 0, 0);
      return dataFim < hoje;
    }).length;
    
    // Verificar se o prazo do projeto passou
    const prazoProjetoPassou = project.prazoHard 
      ? new Date(project.prazoHard) < hoje 
      : false;
    
    // Lógica de classificação:
    // - Em risco: mais de 30% atrasadas OU mais de 5 tarefas atrasadas OU milestone atrasado OU prazo do projeto passou
    // - Atenção: 10-30% atrasadas OU 2-5 tarefas atrasadas OU milestones próximos do prazo
    // - No trilho: menos de 10% atrasadas e menos de 2 tarefas atrasadas
    
    if (prazoProjetoPassou || milestonesAtrasados > 0 || percentualAtrasadas > 30 || atrasadas > 5) {
      return 'EM_RISCO';
    }
    
    if (percentualAtrasadas > 10 || atrasadas >= 2 || (milestones.length > 0 && milestonesAtrasados === 0 && milestones.some((m) => {
      if (!m.dataFim || m.status === 'CONCLUIDO') return false;
      const dataFim = new Date(m.dataFim);
      const diffDays = Math.ceil((dataFim.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays <= 7 && diffDays > 0; // Próximos 7 dias
    }))) {
      return 'ATENCAO';
    }
    
    return 'NO_TRILHO';
  }, [project, overviewTasksTick, location.pathname]);

  // Sincronizar saudeManual com project.saude quando o projeto carregar
  useEffect(() => {
    if (!project) return;
    const calculado = calcularStatusSaude();
    if (project.saude && project.saude !== calculado) {
      // Se o projeto tem um status salvo diferente do calculado, é um override manual
      setSaudeManual(project.saude);
    } else {
      // Se o status salvo é igual ao calculado ou não existe, não há override
      setSaudeManual(null);
    }
  }, [project, calcularStatusSaude, overviewTasksTick]);

  // Define o título da página com o nome do projeto
  useEffect(() => {
    if (project?.nome && pageMeta?.setPageMeta) {
      pageMeta.setPageMeta(project.nome, 'Visão geral, plano, tarefas, time e mais');
    }
  }, [project, pageMeta]);

  // Status calculado automaticamente baseado em atrasos (antes dos returns)
  const statusSaudeCalculado = useMemo(() => {
    return project ? calcularStatusSaude() : 'NO_TRILHO';
  }, [project, calcularStatusSaude, overviewTasksTick]);

  const fetchProject = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    Promise.all([projetosService.buscarPorId(id), projetosService.getLogs(id)])
      .then(([resProj, resLogs]) => {
        const data = (resProj.data as { data?: JapProject })?.data;
        setProject(data ?? null);
        if (!data) setError('Projeto não encontrado.');
        const raw = (resLogs.data as { data?: JapActivityLogItem[] })?.data ?? [];
        setProjectLogs(Array.isArray(raw) ? raw : []);
      })
      .catch(() => {
        setProject(null);
        setProjectLogs([]);
        setError('Projeto não encontrado.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  /** Macros só para o modal de edição — evita pedido extra no primeiro paint. */
  useEffect(() => {
    if (!showEditModal) return;
    let cancelled = false;
    projetosService
      .listar({ filter: 'macros' })
      .then((res) => {
        if (cancelled) return;
        const data = (res.data as { data?: { id: string; nome: string; codigoInterno?: string }[] })?.data ?? [];
        setMacroOptions(data.map((p) => ({ id: p.id, nome: p.nome, codigoInterno: p.codigoInterno })));
      })
      .catch(() => {
        if (!cancelled) setMacroOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [showEditModal]);

  const handleStatusChange = (newStatus: JapProjectStatus) => {
    if (!id || !project) return;
    projetosService.atualizar(id, { status: newStatus }).then((res) => {
      const data = (res.data as { data?: JapProject })?.data;
      if (data) setProject({ ...project, ...data });
    }).catch(() => {});
  };

  const handleSaudeChange = (saude: JapProjectSaude) => {
    if (!id || !project || !canChangeSaude) return;
    
    if (saude === statusSaudeCalculado) {
      setSaudeManual(null);
      projetosService.atualizar(id, { saude: null as any }).then((res) => {
        const data = (res.data as { data?: JapProject })?.data;
        if (data) {
          setProject({ ...project, saude: data.saude || statusSaudeCalculado });
          toast.success('Status de saúde resetado para cálculo automático.');
        }
      }).catch(() => {
        toast.error('Erro ao atualizar status de saúde.');
      });
      return;
    }
    
    setSaudeManual(saude);
    projetosService.atualizar(id, { saude }).then((res) => {
      const data = (res.data as { data?: JapProject })?.data;
      if (data) {
        setProject({ ...project, saude: data.saude });
        toast.success('Status de saúde definido manualmente.');
      }
    }).catch(() => {
      toast.error('Erro ao atualizar status de saúde.');
    });
  };

  const handleSaveEdit = (data: Partial<JapProject>) => {
    if (!project) return;
    projetosService.atualizar(project.id, data as Parameters<typeof projetosService.atualizar>[1]).then((res) => {
      const updated = (res.data as { data?: JapProject })?.data;
      if (updated) setProject({ ...project, ...updated });
      toast.success('Projeto atualizado.');
      setShowEditModal(false);
    }).catch(() => toast.error('Erro ao atualizar projeto.'));
  };

  const handleConfirmDeleteProject = useCallback(() => {
    if (!id) return;
    setDeletingProject(true);
    projetosService
      .excluir(id)
      .then(() => {
        toast.success('Projeto excluído.');
        navigate('/projetos');
      })
      .catch(() => {
        toast.error('Não foi possível excluir o projeto. Verifique sua permissão.');
      })
      .finally(() => setDeletingProject(false));
  }, [id, navigate]);

  if (!id) return <Navigate to="/projetos" replace />;
  if (loading) {
    return <LoadingView variant="embedded" message="Carregando projeto…" />;
  }
  if (error || !project) {
    return (
      <div className={clsx(DesignTokens.border.radius, 'border-red-200 bg-red-50', DesignTokens.card.padding, 'text-center')}>
        <p className={clsx(DesignTokens.text.error, 'font-medium')}>{error ?? 'Projeto não encontrado.'}</p>
        <button
          type="button"
          onClick={() => navigate('/projetos')}
          className={clsx('mt-4', DesignTokens.typography.body, DesignTokens.text.error, 'font-medium hover:underline')}
        >
          Voltar aos projetos
        </button>
      </div>
    );
  }

  const base = `/projetos/${id}`;
  const modulos = project?.modulos ?? [];
  const overviewSlices = getOverviewTaskSlices(id, project.tarefas ?? []);
  const totalTarefas = overviewSlices.length;
  const concluidas = overviewSlices.filter((t) => t.status === 'CONCLUIDA').length;
  const atrasadas = overviewSlices.filter((t) => isTaskPrazoAtrasado(t.prazo, String(t.status))).length;
  const bloqueadas = overviewSlices.filter((t) => t.status === 'BLOQUEADA').length;

  // Usar o status manual (se o PM definiu) ou o calculado automaticamente
  const statusSaudeAtual = saudeManual || statusSaudeCalculado;
  const progressPorTarefas = totalTarefas ? Math.round((concluidas / totalTarefas) * 100) : 0;
  const modulosComTarefas = modulos.filter((m) => (m.tarefas?.length ?? 0) > 0);
  const progressPorModulos =
    modulosComTarefas.length > 0
      ? Math.round(
          modulosComTarefas.reduce((acc, m) => {
            const t = m.tarefas ?? [];
            const total = t.length;
            const done = t.filter((x) => x.status === 'CONCLUIDA').length;
            return acc + (total ? (done / total) * 100 : 0);
          }, 0) / modulosComTarefas.length
        )
      : null;
  const progressPct = progressPorModulos !== null ? progressPorModulos : progressPorTarefas;
  const membros = project.membros ?? [];
  const hoje = new Date().toISOString().slice(0, 10);
  const prazoHardPassou = project.prazoHard && project.prazoHard < hoje;
  const pathnameNorm = location.pathname.replace(/\/$/, '') || '/';
  const baseNorm = base.replace(/\/$/, '');
  const isVisaoGeral = pathnameNorm === baseNorm;

  const handleShowHistory = (tabPath: string) => {
    setHistoryTab(tabPath);
    setShowHistoryModal(true);
  };

  // Obter nome da aba para o título do modal
  const getTabLabel = (tabPath: string): string => {
    if (tabPath === 'visao-geral' || tabPath === '') {
      return 'Visão Geral';
    }
    const tab = TABS.find(t => t.path === tabPath);
    return tab?.label || 'Histórico';
  };

  // Mapear refTipo para aba
  const getTabFromRefType = (refTipo: string): string | null => {
    const mapping: Record<string, string> = {
      'task': 'tarefas',
      'note': 'notas',
      'file': 'arquivos',
      'member': 'time',
      'role': 'papeis',
      'project': 'visao-geral',
      'custom_field': 'campos-customizados',
    };
    return mapping[refTipo] || null;
  };

  // Função auxiliar para formatar texto de ação (similar à LogTab)
  const getActionText = (log: JapActivityLogItem) => {
    const tipo = log.tipoAcao ?? 'alteração';
    const ref = log.refTipo === 'task' ? 'tarefa' : 
                log.refTipo === 'note' ? 'nota' : 
                log.refTipo === 'file' ? 'arquivo' :
                log.refTipo === 'member' ? 'membro' :
                log.refTipo === 'role' ? 'papel' :
                log.refTipo === 'project' ? 'projeto' :
                log.refTipo === 'milestone' ? 'marco' :
                log.refTipo === 'custom_field' ? 'campo customizado' : 'item';
    
    const actionMap: Record<string, string> = {
      criação: 'criou',
      conclusão: 'concluiu',
      edição: 'editou',
      exclusão: 'excluiu',
      atribuição: 'atribuiu',
      alteração: 'alterou',
    };
    
    return {
      action: actionMap[tipo] ?? tipo,
      target: ref,
    };
  };

  // Filtrar logs por aba
  const getLogsByTab = (tabPath: string): JapActivityLogItem[] => {
    if (tabPath === 'log') {
      // A aba Log mostra todos os logs
      return projectLogs;
    }
    
    // Normalizar path da visão geral
    const normalizedPath = tabPath === '' || tabPath === 'visao-geral' ? 'visao-geral' : tabPath;
    
    // Filtrar logs baseado no refTipo
    return projectLogs.filter((log) => {
      const logTab = getTabFromRefType(log.refTipo || '');
      return logTab === normalizedPath;
    });
  };

  // Formatar log para exibição
  const formatLogEntry = (log: JapActivityLogItem) => {
    const { action, target } = getActionText(log);
    const authorName = log.autor?.name || 'Usuário desconhecido';
    const timeAgo = formatDistanceToNow(new Date(log.criadoEm), { addSuffix: true, locale: ptBR });
    
    return {
      action: `${action} ${target}`,
      author: authorName,
      time: timeAgo,
    };
  };

  const isTarefasTab = pathnameNorm.includes('/tarefas');

  return (
    <div className={DesignTokens.spacing.section}>
      {/*
        Uma única barrinha: abas + (na Visão Geral) fase/saúde no mesmo eixo rolável;
        membro/editar/excluir fixos à direita (PageToolbar-style).
      */}
      <div className="isolate flex w-full min-w-0 items-center gap-2 pb-1">
        <div
          className="relative z-0 min-h-10 min-w-0 flex-1 overflow-x-auto overflow-y-hidden [-webkit-overflow-scrolling:touch]"
          style={{ scrollbarWidth: 'thin' }}
        >
          <div
            className={clsx(
              'flex w-max max-w-none min-h-10 items-center',
              DesignTokens.spacing.gapSmall,
              'px-0.5'
            )}
          >
            <nav
              className={clsx('flex shrink-0 items-center', DesignTokens.spacing.gapSmall)}
              aria-label="Abas do projeto"
            >
              {TABS.map((tab) => (
                <NavLink
                  key={tab.path}
                  to={tab.path ? `${base}/${tab.path}` : base}
                  end={!tab.path}
                  className={({ isActive }) =>
                    clsx(
                      'flex-shrink-0 h-10 inline-flex items-center px-3 text-sm font-medium',
                      DesignTokens.border.radiusSmall,
                      DesignTokens.animation.transition,
                      isActive
                        ? clsx(DesignTokens.bg.dark, DesignTokens.typography.onDarkSurface, 'shadow-md')
                        : clsx(DesignTokens.bg.primary, DesignTokens.border.default, DesignTokens.text.secondary, 'shadow-sm hover:shadow-md hover:text-zinc-700')
                    )
                  }
                >
                  {tab.label}
                </NavLink>
              ))}
            </nav>

            {isVisaoGeral && (
              <>
                <div
                  className="mx-0.5 hidden h-6 w-px shrink-0 bg-zinc-200/90 sm:block"
                  aria-hidden
                />
                <div className="relative shrink-0">
                  <select
                    value={project.status}
                    onChange={(e) => handleStatusChange(e.target.value as JapProjectStatus)}
                    className={clsx(
                      'appearance-none py-2 pl-3 pr-9 h-10 max-w-[11rem] min-[480px]:max-w-[14rem] sm:max-w-[18rem]',
                      DesignTokens.border.radius,
                      DesignTokens.border.strong,
                      DesignTokens.bg.primary,
                      DesignTokens.typography.label,
                      DesignTokens.text.primary,
                      'focus:border-zinc-500 focus:outline-none'
                    )}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className={clsx(
                      'pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2',
                      DesignTokens.text.tertiary
                    )}
                  />
                </div>
                {(() => {
                  const statusAtual = statusSaudeAtual;
                  const optAtual = SAUDE_OPTIONS.find((opt) => opt.value === statusAtual) || SAUDE_OPTIONS[0];
                  const temOverrideManual = saudeManual !== null;

                  return (
                    <div className="relative shrink-0">
                      {canChangeSaude ? (
                        <select
                          value={temOverrideManual ? statusAtual : statusSaudeCalculado}
                          onChange={(e) => {
                            const novoValor = e.target.value;
                            if (novoValor === 'AUTO') {
                              setSaudeManual(null);
                              projetosService
                                .atualizar(id!, { saude: statusSaudeCalculado as any })
                                .then((res) => {
                                  const data = (res.data as { data?: JapProject })?.data;
                                  if (data) {
                                    setProject({ ...project!, saude: statusSaudeCalculado });
                                    toast.success('Status resetado para cálculo automático.');
                                  }
                                })
                                .catch(() => {
                                  toast.error('Erro ao resetar status.');
                                });
                            } else {
                              handleSaudeChange(novoValor as JapProjectSaude);
                            }
                          }}
                          className={clsx(
                            'appearance-none rounded-lg px-3 py-1.5 text-xs font-medium text-white transition-all duration-200 h-10 min-w-[7.5rem] pr-9 cursor-pointer',
                            optAtual.color,
                            'shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2',
                            optAtual.value === 'NO_TRILHO'
                              ? 'focus:ring-emerald-300'
                              : optAtual.value === 'ATENCAO'
                                ? 'focus:ring-amber-300'
                                : 'focus:ring-red-300'
                          )}
                          title={
                            temOverrideManual
                              ? "Status definido manualmente. Selecione 'Automático' para usar o cálculo baseado em atrasos."
                              : 'Status calculado automaticamente. Clique para definir manualmente.'
                          }
                        >
                          {temOverrideManual && (
                            <option value="AUTO" className="bg-white text-zinc-900">
                              Automático ({SAUDE_OPTIONS.find((o) => o.value === statusSaudeCalculado)?.label})
                            </option>
                          )}
                          {SAUDE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value} className="bg-white text-zinc-900">
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div
                          className={clsx(
                            'inline-flex h-10 items-center rounded-lg px-3 py-1.5 text-xs font-medium text-white',
                            optAtual.color,
                            'shadow-md opacity-100'
                          )}
                          title={
                            temOverrideManual
                              ? 'Status definido manualmente pelo dono do projeto'
                              : 'Status calculado automaticamente baseado em atrasos'
                          }
                        >
                          {optAtual.label}
                          {temOverrideManual && (
                            <span className="ml-1.5 text-[10px] opacity-75">(Manual)</span>
                          )}
                        </div>
                      )}
                      {canChangeSaude && (
                        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/90 drop-shadow-sm" />
                      )}
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        </div>

        <div
          className={clsx(
            'flex shrink-0 items-center gap-2 border-l border-zinc-200/90 pl-2 sm:pl-3'
          )}
        >
            <div className="flex max-w-[11rem] flex-shrink-0 items-center gap-1.5 sm:max-w-none" title="Membros do projeto">
              {membros.slice(0, 5).map((m) => (
                <Avatar
                  key={m.userId}
                  initials={m.user?.name?.slice(0, 2).toUpperCase() ?? '?'}
                  size="sm"
                  className="border-2 border-white shadow-sm ring-1 ring-zinc-200/80"
                />
              ))}
              {membros.length > 5 && (
                <span
                  className={clsx(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white shadow-sm ring-1 ring-zinc-200/80',
                    DesignTokens.bg.tertiary,
                    DesignTokens.typography.bodySmall,
                    DesignTokens.text.secondary
                  )}
                >
                  +{membros.length - 5}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className={clsx(
                'h-10 w-10 flex shrink-0 items-center justify-center rounded-xl border border-zinc-300 bg-white p-0 text-zinc-700 transition-colors hover:border-zinc-400 hover:bg-zinc-50'
              )}
              title="Editar projeto"
              aria-label="Editar projeto"
            >
              <Pencil className="h-5 w-5 flex-shrink-0" />
            </button>
            {canDeleteProject && (
              <button
                type="button"
                onClick={() => setShowDeleteProjectDialog(true)}
                className={clsx(
                  'h-10 w-10 flex shrink-0 items-center justify-center rounded-xl border border-red-200 bg-white p-0 text-red-600 transition-colors hover:border-red-300 hover:bg-red-50'
                )}
                title="Excluir projeto"
                aria-label="Excluir projeto"
              >
                <Trash2 className="h-5 w-5 flex-shrink-0" />
              </button>
            )}
          </div>
        </div>

      {showEditModal && (
        <ModalEditarProjeto
          project={project}
          onClose={() => setShowEditModal(false)}
          onSave={handleSaveEdit}
          opcoesMacro={macroOptions}
        />
      )}

      <ConfirmDialog
        open={showDeleteProjectDialog}
        onClose={() => {
          if (!deletingProject) setShowDeleteProjectDialog(false);
        }}
        onConfirm={handleConfirmDeleteProject}
        title="Excluir projeto"
        message={
          <>
            <p>
              Excluir <strong>{project.nome}</strong>? Esta ação não pode ser desfeita. Tarefas, marcos e dados
              vinculados a este projeto serão removidos.
            </p>
            {modulos.length > 0 ? (
              <p className="mt-2 text-amber-800">
                Este projeto tem {modulos.length} módulo(s): ao excluir o pai, os módulos permanecem no sistema como
                projetos sem vínculo de hierarquia.
              </p>
            ) : null}
          </>
        }
        confirmLabel={deletingProject ? 'Excluindo…' : 'Excluir definitivamente'}
        variant="danger"
      />

      {showNovoModuloModal && project && (
        <ModalNovoProjeto
          projetoPaiId={project.id}
          projetoNomePai={project.nome}
          onClose={() => setShowNovoModuloModal(false)}
          onCreated={(newId) => {
            setShowNovoModuloModal(false);
            fetchProject();
            navigate(`/projetos/${newId}`);
          }          }
        />
      )}

      {/* Conteúdo das tabs */}
      {isTarefasTab ? (
        <Routes>
          <Route
                path="tarefas"
                element={
                  <TarefasTab
                    projectId={id!}
                    seedJapTasks={project.tarefas ?? []}
                    members={membros}
                    onShowHistory={() => handleShowHistory('tarefas')}
                  />
                }
              />
        </Routes>
      ) : (
        <>
          {isVisaoGeral && (
            <div
              className={clsx(
                DesignTokens.card.base,
                DesignTokens.card.padding,
                DesignTokens.animation.transition,
                'space-y-4'
              )}
            >
              {isModulo && project.projetoPai && (
                <div className={clsx('flex flex-wrap items-center', DesignTokens.spacing.gapSmall, '-mt-2')}>
                  <a
                    href={`/projetos/${project.projetoPai.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/projetos/${project.projetoPai!.id}`);
                    }}
                    className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'hover:text-zinc-900 hover:underline')}
                  >
                    ← Projeto pai: {project.projetoPai.nome}
                  </a>
                </div>
              )}

              {/* Progresso + datas */}
              <div className="space-y-3">
                <div>
                  <p className={DesignTokens.projectOverview.eyebrow}>
                    Progresso geral
                    {modulos.length > 0 ? ` · média de ${modulos.length} módulo(s)` : ''}
                  </p>
                  <div className={clsx('mt-2 flex items-center gap-4 max-w-3xl')}>
                    <div className="min-w-0 flex-1">
                      <ProgressBar value={progressPct} max={100} showLabel={false} className="[&>div]:h-2.5" />
                    </div>
                    <span
                      className={clsx(
                        DesignTokens.typography.valueSmall,
                        DesignTokens.text.primary,
                        'w-14 shrink-0 text-right tabular-nums'
                      )}
                    >
                      {progressPct}%
                    </span>
                  </div>
                </div>

                {modulos.length > 0 && (
                  <div
                    className={clsx(
                      DesignTokens.border.radiusSmall,
                      DesignTokens.bg.secondary,
                      DesignTokens.border.default,
                      'p-4 space-y-3'
                    )}
                  >
                    <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Por módulo</p>
                    {modulos.map((m) => {
                      const mTarefas = m.tarefas ?? [];
                      const mTotal = mTarefas.length;
                      const mDone = mTarefas.filter((t) => t.status === 'CONCLUIDA').length;
                      const mPct = mTotal ? Math.round((mDone / mTotal) * 100) : 0;
                      return (
                        <div key={m.id} className={clsx('flex flex-col gap-2 sm:flex-row sm:items-center', DesignTokens.spacing.gap)}>
                          <span
                            className={clsx(
                              DesignTokens.typography.bodySmall,
                              DesignTokens.text.secondary,
                              'w-full shrink-0 sm:w-40 truncate font-medium'
                            )}
                            title={m.nome}
                          >
                            {m.nome}
                          </span>
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <div className="min-w-0 flex-1">
                              <ProgressBar value={mPct} max={100} showLabel={false} />
                            </div>
                            <span
                              className={clsx(
                                DesignTokens.typography.bodySmall,
                                DesignTokens.text.tertiary,
                                'w-10 shrink-0 text-right tabular-nums'
                              )}
                            >
                              {mPct}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className={clsx('grid grid-cols-1 gap-3 sm:grid-cols-3')}>
                  <div className={DesignTokens.projectOverview.dateCell}>
                    <p className={DesignTokens.projectOverview.dateLabel}>Início</p>
                    <p className={DesignTokens.projectOverview.dateValue}>
                      {project.dataInicio ? new Date(project.dataInicio).toLocaleDateString('pt-BR') : '—'}
                    </p>
                  </div>
                  <div className={DesignTokens.projectOverview.dateCell}>
                    <p className={DesignTokens.projectOverview.dateLabel}>Término planejado</p>
                    <p className={DesignTokens.projectOverview.dateValue}>
                      {project.dataTerminoPlanejada
                        ? new Date(project.dataTerminoPlanejada).toLocaleDateString('pt-BR')
                        : '—'}
                    </p>
                  </div>
                  <div
                    className={clsx(
                      DesignTokens.projectOverview.dateCell,
                      prazoHardPassou && 'border-red-200 bg-red-50/80'
                    )}
                  >
                    <p
                      className={clsx(
                        DesignTokens.projectOverview.dateLabel,
                        prazoHardPassou && DesignTokens.text.error
                      )}
                    >
                      Prazo hard
                    </p>
                    <p
                      className={clsx(
                        DesignTokens.projectOverview.dateValue,
                        prazoHardPassou && clsx(DesignTokens.text.error, 'font-semibold')
                      )}
                    >
                      {project.prazoHard ? new Date(project.prazoHard).toLocaleDateString('pt-BR') : '—'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Resumo de tarefas */}
              <div className={clsx('pt-3', DesignTokens.projectOverview.sectionDivider)}>
                <h3 className={clsx(DesignTokens.typography.cardTitle, 'mb-1')}>Resumo</h3>
                <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mb-3')}>
                  Visão rápida das tarefas deste projeto
                </p>
                <div className={DesignTokens.projectOverview.statGrid}>
                  <div className={DesignTokens.projectOverview.statCard}>
                    <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'bg-zinc-100')}>
                      <CheckSquare className={clsx('h-5 w-5', DesignTokens.text.secondary)} />
                    </div>
                    <div className="min-w-0">
                      <p className={DesignTokens.projectOverview.statValue}>{totalTarefas}</p>
                      <p className={DesignTokens.projectOverview.statLabel}>Total</p>
                    </div>
                  </div>
                  <div className={DesignTokens.projectOverview.statCard}>
                    <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'bg-emerald-100')}>
                      <CheckCircle className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div className="min-w-0">
                      <p className={DesignTokens.projectOverview.statValue}>{concluidas}</p>
                      <p className={DesignTokens.projectOverview.statLabel}>Concluídas</p>
                    </div>
                  </div>
                  <div className={DesignTokens.projectOverview.statCard}>
                    <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'bg-amber-100')}>
                      <AlertCircle className="h-5 w-5 text-amber-600" />
                    </div>
                    <div className="min-w-0">
                      <p className={DesignTokens.projectOverview.statValue}>{atrasadas}</p>
                      <p className={DesignTokens.projectOverview.statLabel}>Atrasadas</p>
                    </div>
                  </div>
                  <div className={DesignTokens.projectOverview.statCard}>
                    <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'bg-red-100')}>
                      <Lock className="h-5 w-5 text-red-600" />
                    </div>
                    <div className="min-w-0">
                      <p className={DesignTokens.projectOverview.statValue}>{bloqueadas}</p>
                      <p className={DesignTokens.projectOverview.statLabel}>Bloqueadas</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Escopo */}
              <div className={clsx('pt-3', DesignTokens.projectOverview.sectionDivider)}>
                <h3 className={clsx(DesignTokens.typography.cardTitle, 'mb-1')}>Escopo</h3>
                <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mb-3')}>
                  Objetivo, critérios de sucesso e riscos
                </p>
                <ProjetoEscopoSection project={project} compact />
              </div>
            </div>
          )}
          <div className={clsx(DesignTokens.card.base, 'overflow-hidden', DesignTokens.animation.transition)}>
            <Routes>
              <Route
                index
                element={
                  <VisaoGeralTab
                    project={project}
                    canCreateModulo={canCreateModulo && !isModulo}
                    onCriarModulo={() => setShowNovoModuloModal(true)}
                    onNavigateModulo={(moduleId) => navigate(`/projetos/${moduleId}`)}
                    onShowHistory={() => handleShowHistory('visao-geral')}
                  />
                }
              />
              <Route path="time" element={<TimeTab projectId={id} members={membros} onShowHistory={() => handleShowHistory('time')} />} />
              <Route path="papeis" element={<PapeisTab onShowHistory={() => handleShowHistory('papeis')} />} />
              <Route path="notas" element={<NotasTab projectId={id} onShowHistory={() => handleShowHistory('notas')} />} />
              <Route path="arquivos" element={<ArquivosTab projectId={id} onShowHistory={() => handleShowHistory('arquivos')} />} />
              <Route
                path="campos-customizados"
                element={
                  <CamposCustomizadosTab
                    project={project}
                    onShowHistory={() => handleShowHistory('campos-customizados')}
                  />
                }
              />
              <Route path="log" element={<LogTab projectId={id} onShowHistory={() => handleShowHistory('log')} />} />
              <Route path="*" element={<Navigate to={base} replace />} />
            </Routes>
          </div>
        </>
      )}

      {/* Modal de Histórico */}
      {showHistoryModal && (
        <div className={DesignTokens.modal.overlay}>
          <div className={clsx(DesignTokens.modal.container, 'max-w-3xl')}>
            <div className={clsx(DesignTokens.modal.header, 'flex items-center justify-between')}>
              <div className={clsx('flex items-center', DesignTokens.spacing.gap)}>
                <History className={clsx('h-5 w-5', DesignTokens.text.secondary)} />
                <h2 className={DesignTokens.typography.modalTitle}>
                  Histórico de Alterações - {getTabLabel(historyTab)}
                </h2>
              </div>
              <button
                onClick={() => setShowHistoryModal(false)}
                className={clsx(DesignTokens.button.icon, 'p-2')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className={clsx(DesignTokens.modal.body, 'flex-1 overflow-y-auto')}>
              <div className={DesignTokens.spacing.section}>
                {getLogsByTab(historyTab).length > 0 ? (
                  getLogsByTab(historyTab).map((log) => {
                    const formatted = formatLogEntry(log);
                    return (
                      <div key={log.id} className={clsx('border-l-2 border-zinc-200 pl-4 pb-4')}>
                        <div className={clsx('flex items-start', DesignTokens.spacing.gap)}>
                          <div className={clsx('w-2 h-2 rounded-full bg-zinc-400 mt-1.5')} />
                          <div className="flex-1">
                            <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, 'font-medium')}>{formatted.action}</p>
                            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-1')}>Por {formatted.author} • {formatted.time}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className={clsx('text-center py-8', DesignTokens.text.muted)}>
                    <History className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>Nenhuma alteração registrada nesta aba ainda.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
