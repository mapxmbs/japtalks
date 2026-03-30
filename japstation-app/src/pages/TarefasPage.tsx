import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckSquare, ListTodo, AlertTriangle, Calendar, FolderKanban, X, Flag, Users, Tag, UserPlus, Send, Edit, CheckCircle2, Search, ChevronDown, Filter, CheckCircle, Trash2, ArrowRightLeft, Check } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';
import { tasksService, type TaskListItem } from '@/services/tasks.service';
import { projetosService } from '@/services/projetos.service';
import { teamService } from '@/services/team.service';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { useJapPermissions } from '@/hooks/useJapPermissions';
import toast from 'react-hot-toast';
import { formatDateBR } from '@/utils/formatDate';
import { LoadingView } from '@/components/ui/LoadingView';

const TABS = [
  { id: 'minhas', label: 'Minhas tarefas', icon: CheckSquare },
  { id: 'criadas', label: 'Criadas por mim', icon: UserPlus },
  { id: 'vencidas', label: 'Prazos vencidos', icon: AlertTriangle },
  { id: 'delegadas-para', label: 'Delegadas para mim', icon: Send },
  { id: 'delegadas-por', label: 'Delegadas por mim', icon: ListTodo },
  { id: 'concluidas', label: 'Concluídas', icon: CheckCircle },
] as const;

type TabId = (typeof TABS)[number]['id'];

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  NAO_INICIADA: { label: 'Não Iniciada', color: DesignTokens.text.secondary, bg: DesignTokens.bg.tertiary },
  EM_ANDAMENTO: { label: 'Em Andamento', color: 'text-blue-600', bg: 'bg-blue-100' },
  EM_REVISAO: { label: 'Em Revisão', color: DesignTokens.text.warning, bg: 'bg-amber-100' },
  BLOQUEADA: { label: 'Bloqueada', color: DesignTokens.text.error, bg: 'bg-red-100' },
  CONCLUIDA: { label: 'Concluída', color: DesignTokens.text.success, bg: 'bg-emerald-100' },
  CANCELADA: { label: 'Cancelada', color: DesignTokens.text.tertiary, bg: DesignTokens.bg.tertiary },
};

const PRIORITY_CONFIG: Record<string, { label: string; color: string }> = {
  BAIXA: { label: 'Baixa', color: DesignTokens.text.secondary },
  MEDIA: { label: 'Média', color: DesignTokens.text.warning },
  ALTA: { label: 'Alta', color: DesignTokens.text.error },
};




export const TarefasPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const viewFromUrl = searchParams.get('view') as TabId | null;
  const initialTab: TabId = viewFromUrl && TABS.some((t) => t.id === viewFromUrl) ? viewFromUrl : 'minhas';
  const [tab, setTab] = useState<TabId>(initialTab);
  const [selectedTask, setSelectedTask] = useState<TaskListItem | null>(null);
  const [tasks, setTasks] = useState<TaskListItem[]>([]);
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState<Partial<TaskListItem>>({});
  
  
  // Estado de seleção em massa
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkStatusMenu, setShowBulkStatusMenu] = useState(false);
  const bulkStatusRef = useRef<HTMLDivElement>(null);

  const { user } = useAuthGuard();
  const japPerms = useJapPermissions();
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<{ id: string; nome: string; codigoInterno: string }[]>([]);
  const [teamMembers, setTeamMembers] = useState<{ id: string; name: string | null }[]>([]);

  // Estados para filtros
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filters, setFilters] = useState<{
    status?: string;
    prioridade?: string;
    projetoId?: string;
    dataInicio?: string;
    dataFim?: string;
    prazoInicio?: string;
    prazoFim?: string;
  }>({});
  const [search, setSearch] = useState('');
  
  useEffect(() => {
    const v = searchParams.get('view') as TabId | null;
    if (v && TABS.some((t) => t.id === v)) setTab(v);
  }, [searchParams]);

  // Detectar parâmetro filter=abertas da URL e aplicar filtro automaticamente
  useEffect(() => {
    const filterParam = searchParams.get('filter');
    if (filterParam === 'abertas') {
      // O filtro será aplicado no useMemo de listToShow
      // Não precisamos fazer nada aqui, apenas garantir que o parâmetro seja detectado
    }
  }, [searchParams]);

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      const res = await tasksService.listar();
      setTasks(res.data?.data ?? []);
    } catch {
      toast.error('Erro ao carregar tarefas');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.allSettled([
      tasksService.listar(),
      projetosService.listar({ filter: 'todos' }),
      teamService.listar(),
    ])
      .then(([tasksRes, projRes, teamRes]) => {
        if (cancelled) return;
        if (tasksRes.status === 'fulfilled') {
          setTasks(tasksRes.value.data?.data ?? []);
        } else {
          toast.error('Erro ao carregar tarefas');
          setTasks([]);
        }
        if (projRes.status === 'fulfilled') {
          const data = (projRes.value.data as { data?: any[] })?.data ?? [];
          setProjects(data.map((p: any) => ({ id: p.id, nome: p.nome, codigoInterno: p.codigoInterno })));
        }
        if (teamRes.status === 'fulfilled') {
          setTeamMembers((teamRes.value.data as { data?: { id: string; name: string | null }[] })?.data ?? []);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const userId = user?.id;
  const hoje = new Date().toISOString().slice(0, 10);
  
  const minhas = useMemo(() => tasks.filter((t) => t.responsavelId === userId && t.status !== 'CONCLUIDA'), [tasks, userId]);
  const criadas = useMemo(() => tasks.filter((t) => t.responsavelId === userId), [tasks, userId]);
  const vencidas = useMemo(() => tasks.filter((t) => t.prazo && t.prazo.slice(0, 10) < hoje && !['CONCLUIDA', 'CANCELADA'].includes(t.status)), [tasks, hoje]);
  const delegadasPara = useMemo(() => tasks.filter((t) => t.responsavelId === userId && t.status !== 'CONCLUIDA'), [tasks, userId]);
  const delegadasPor = useMemo(() => tasks.filter((t) => t.responsavelId !== userId && t.responsavelId !== null), [tasks, userId]);
  const concluidas = useMemo(() => tasks.filter((t) => t.status === 'CONCLUIDA'), [tasks]);

  const setTabAndUrl = (id: TabId) => {
    setTab(id);
    setSelectedIds(new Set());
    if (id === 'minhas') setSearchParams({});
    else setSearchParams({ view: id });
  };

  const getListLabel = () => {
    const statusParam = searchParams.get('status');
    const allParam = searchParams.get('all');
    
    if (statusParam === 'BLOQUEADA') {
      return 'Tarefas Bloqueadas';
    }
    if (allParam === 'true') {
      return 'Todas as Tarefas Abertas';
    }
    
    switch (tab) {
      case 'minhas': return 'Minhas tarefas';
      case 'criadas': return 'Criadas por mim';
      case 'vencidas': return 'Prazos vencidos';
      case 'delegadas-para': return 'Delegadas para mim';
      case 'delegadas-por': return 'Delegadas por mim';
      case 'concluidas': return 'Tarefas concluídas';
      default: return 'Tarefas';
    }
  };

  // Verificar filtros da URL
  const filterParam = searchParams.get('filter');
  const allParam = searchParams.get('all');
  const statusParam = searchParams.get('status');
  
  const getListToShow = () => {
    // Se há filtro de status específico, mostrar todas as tarefas com esse status
    if (statusParam) {
      return tasks.filter(t => t.status === statusParam);
    }
    
    // Se all=true e filter=abertas, mostrar todas as tarefas abertas
    if (filterParam === 'abertas' && allParam === 'true') {
      return tasks.filter(t => t.status !== 'CONCLUIDA');
    }
    
    // Caso contrário, usar as abas normais
    switch (tab) {
      case 'minhas': return minhas;
      case 'criadas': return criadas;
      case 'vencidas': return vencidas;
      case 'delegadas-para': return delegadasPara;
      case 'delegadas-por': return delegadasPor;
      case 'concluidas': return concluidas;
      default: return [];
    }
  };

  const baseList = getListToShow();
  
  // Aplicar filtros adicionais e busca
  const listToShow = useMemo(() => {
    let filtered = [...baseList];
    
    // Aplicar busca
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((t) =>
        t.titulo.toLowerCase().includes(q) ||
        (t.projeto?.nome?.toLowerCase().includes(q) ?? false) ||
        (t.responsavel?.name?.toLowerCase().includes(q) ?? false)
      );
    }
    
    // Filtro de "abertas" da URL - sempre exclui tarefas com status "CONCLUIDA"
    // Mas não aplica se estiver na aba de concluídas ou se já foi aplicado acima
    if (filterParam === 'abertas' && tab !== 'concluidas' && allParam !== 'true' && !statusParam) {
      filtered = filtered.filter(t => t.status !== 'CONCLUIDA');
    }
    
    if (filters.status) {
      filtered = filtered.filter(t => t.status === filters.status);
    }
    
    if (filters.prioridade) {
      filtered = filtered.filter(t => t.prioridade === filters.prioridade);
    }
    
    if (filters.projetoId) {
      filtered = filtered.filter(t => t.projetoId === filters.projetoId);
    }
    
    // Filtro por data de início
    if (filters.dataInicio) {
      filtered = filtered.filter(t => {
        if (!t.dataInicio) return false;
        return t.dataInicio >= filters.dataInicio!;
      });
    }
    
    if (filters.dataFim) {
      filtered = filtered.filter(t => {
        if (!t.prazo) return false;
        return t.prazo <= filters.dataFim!;
      });
    }
    
    // Filtro por prazo (início)
    if (filters.prazoInicio) {
      filtered = filtered.filter(t => {
        if (!t.prazo) return false;
        return t.prazo >= filters.prazoInicio!;
      });
    }
    
    // Filtro por prazo (fim)
    if (filters.prazoFim) {
      filtered = filtered.filter(t => {
        if (!t.prazo) return false;
        return t.prazo <= filters.prazoFim!;
      });
    }
    
    return filtered;
  }, [baseList, filters, searchParams, search]);
  
  const listLabel = getListLabel();
  
  const hasActiveFilters = filters.status || filters.prioridade || filters.projetoId || 
    filters.dataInicio || filters.dataFim || filters.prazoInicio || filters.prazoFim;
  
  const handleClearFilters = () => {
    setFilters({});
  };

  // Fechar menu de status ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (bulkStatusRef.current && !bulkStatusRef.current.contains(event.target as Node)) {
        setShowBulkStatusMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handlers de seleção
  const handleToggleSelect = (taskId: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === listToShow.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(listToShow.map(t => t.id)));
    }
  };

  const handleClearSelection = () => {
    setSelectedIds(new Set());
  };

  const handleBulkComplete = async () => {
    try {
      await Promise.all(Array.from(selectedIds).map(id => tasksService.atualizarStatus(id, 'CONCLUIDA')));
      setTasks(tasks.map(t => selectedIds.has(t.id) ? { ...t, status: 'CONCLUIDA' } : t));
      setSelectedIds(new Set());
    } catch {
      toast.error('Erro ao concluir tarefas');
    }
  };

  const handleBulkDelete = () => {
    setTasks(tasks.filter(t => !selectedIds.has(t.id)));
    setSelectedIds(new Set());
  };

  const handleBulkStatusChange = async (newStatus: string) => {
    try {
      await Promise.all(Array.from(selectedIds).map(id => tasksService.atualizarStatus(id, newStatus)));
      setTasks(tasks.map(t => selectedIds.has(t.id) ? { ...t, status: newStatus } : t));
      setSelectedIds(new Set());
      setShowBulkStatusMenu(false);
    } catch {
      toast.error('Erro ao alterar status');
    }
  };

  const handleMarkComplete = async (taskId: string) => {
    try {
      await tasksService.atualizarStatus(taskId, 'CONCLUIDA');
      setTasks(tasks.map(t => t.id === taskId ? { ...t, status: 'CONCLUIDA' } : t));
    } catch {
      toast.error('Erro ao concluir tarefa');
    }
  };

  const handleEdit = (task: TaskListItem) => {
    setSelectedTask(task);
    setEditForm({
      titulo: task.titulo,
      descricao: task.descricao,
      status: task.status,
      prioridade: task.prioridade,
      prazo: task.prazo,
      dataInicio: task.dataInicio,
      projetoId: task.projetoId,
    });
    setEditMode(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedTask || !editForm.titulo) return;
    try {
      await tasksService.atualizar(selectedTask.id, {
        titulo: editForm.titulo as string,
        descricao: editForm.descricao as string | undefined,
        status: editForm.status as string | undefined,
        prioridade: editForm.prioridade as string | undefined,
        prazo: editForm.prazo as string | undefined,
        dataInicio: editForm.dataInicio as string | undefined,
      });
      await fetchTasks();
      setEditMode(false);
      setSelectedTask(null);
      setEditForm({});
      toast.success('Tarefa atualizada');
    } catch {
      toast.error('Erro ao atualizar tarefa');
    }
  };

  const handleCancelEdit = () => {
    setEditMode(false);
    setSelectedTask(null);
    setEditForm({});
  };

  const handleCreateTask = async (newTask: Partial<TaskListItem>) => {
    if (!newTask.titulo || !newTask.projetoId) return;
    try {
      await tasksService.criar({
        projetoId: newTask.projetoId,
        titulo: newTask.titulo,
        descricao: newTask.descricao,
        responsavelId: newTask.responsavelId || null,
        status: newTask.status,
        prioridade: newTask.prioridade,
        prazo: newTask.prazo,
        dataInicio: newTask.dataInicio,
        tags: newTask.tags,
      });
      await fetchTasks();
      setShowNewTaskModal(false);
      toast.success('Tarefa criada');
    } catch {
      toast.error('Erro ao criar tarefa');
    }
  };


  const filterOptions = TABS.map(t => ({ 
    id: t.id, 
    label: t.label,
    icon: t.icon,
    badge: t.id === 'vencidas' ? vencidas.length : undefined
  }));
  
  return (
    <div className={DesignTokens.spacing.section}>
      <PageToolbar
        filters={filterOptions}
        activeFilter={tab}
        onFilterChange={(id) => setTabAndUrl(id as TabId)}
        searchPlaceholder="Buscar por título, projeto ou responsável..."
        searchValue={search}
        onSearchChange={setSearch}
        showPrimaryAction={japPerms.canEditDesignated || japPerms.canCreateProjects || japPerms.canManagePlatform}
        primaryActionLabel="Nova tarefa"
        onPrimaryAction={() => setShowNewTaskModal(true)}
      />
      
      <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding, DesignTokens.animation.transition)}>

        <div className="min-h-[280px]">
          <div className={clsx("flex items-center justify-between", DesignTokens.spacing.gapSmall, "mb-4")}>
            <h2 className={DesignTokens.typography.sectionTitle}>{listLabel} ({listToShow.length})</h2>
            <div className={clsx("flex items-center", DesignTokens.spacing.gapSmall)}>
              {hasActiveFilters && (
                <button
                  onClick={handleClearFilters}
                  className={clsx(DesignTokens.button.ghost, DesignTokens.typography.bodySmall)}
                >
                  <X className="h-3.5 w-3.5" />
                  Limpar filtros
                </button>
              )}
              <button
                onClick={() => setShowFilterModal(true)}
                className={clsx(
                  DesignTokens.spacing.gapSmall,
                  hasActiveFilters
                    ? DesignTokens.button.primary
                    : DesignTokens.button.secondary
                )}
              >
                <Filter className="h-4 w-4" />
                Filtros
                {hasActiveFilters && (
                  <span className={clsx("ml-1 min-w-[18px] h-4 px-1", DesignTokens.border.radiusSmall, "rounded-full", DesignTokens.bg.primary, DesignTokens.text.primary, DesignTokens.typography.bodySmall, "font-semibold flex items-center justify-center")}>
                    {[filters.status, filters.prioridade, filters.projetoId, filters.dataInicio, filters.dataFim, filters.prazoInicio, filters.prazoFim].filter(Boolean).length}
                  </span>
                )}
              </button>
            </div>
          </div>
          {selectedIds.size > 0 && (
            <div className={clsx(
              'flex flex-wrap items-center justify-between gap-3 px-5 py-3 mb-4',
              DesignTokens.border.radius,
              DesignTokens.bg.tertiary,
              DesignTokens.animation.transition,
            )}>
              <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall)}>
                <button
                  onClick={handleSelectAll}
                  className={clsx(
                    'w-5 h-5 flex-shrink-0', DesignTokens.border.radiusSmall, 'border-2 flex items-center justify-center',
                    selectedIds.size === listToShow.length
                      ? 'border-zinc-900 bg-zinc-900'
                      : 'border-zinc-400 bg-white hover:border-zinc-600',
                    DesignTokens.animation.transition,
                  )}
                >
                  {selectedIds.size === listToShow.length && <Check className="w-3.5 h-3.5 text-white" />}
                  {selectedIds.size > 0 && selectedIds.size < listToShow.length && (
                    <div className="w-2 h-0.5 bg-zinc-400 rounded-full" />
                  )}
                </button>
                <span className="text-sm font-semibold text-zinc-900">
                  {selectedIds.size} {selectedIds.size === 1 ? 'tarefa selecionada' : 'tarefas selecionadas'}
                </span>
                <button
                  onClick={handleClearSelection}
                  className={clsx(DesignTokens.button.icon)}
                  title="Limpar seleção"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall)}>
                <button
                  onClick={handleBulkComplete}
                  className={clsx(
                    'inline-flex items-center gap-2 px-4 py-2 rounded-xl',
                    'bg-emerald-600 text-white text-sm font-medium',
                    'hover:bg-emerald-700 transition-colors shadow-sm',
                  )}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Concluir
                </button>
                <div ref={bulkStatusRef} className="relative">
                  <button
                    onClick={() => setShowBulkStatusMenu(!showBulkStatusMenu)}
                    className={clsx(DesignTokens.button.secondary, 'text-sm')}
                  >
                    <ArrowRightLeft className="w-4 h-4" />
                    Mudar Status
                    <ChevronDown className={clsx('w-3.5 h-3.5 transition-transform', showBulkStatusMenu && 'rotate-180')} />
                  </button>
                  {showBulkStatusMenu && (
                    <div className={clsx(
                      'absolute right-0 top-full mt-2 z-50 w-52',
                      DesignTokens.bg.primary, DesignTokens.border.radius,
                      'shadow-xl overflow-hidden ring-1 ring-zinc-200',
                    )}>
                      <div className="py-1">
                        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                          <button
                            key={key}
                            onClick={() => handleBulkStatusChange(key)}
                            className={clsx(
                              'w-full px-4 py-2.5 text-left text-sm font-medium',
                              'hover:bg-zinc-50 transition-colors',
                              'flex items-center gap-2.5',
                              'text-zinc-700',
                            )}
                          >
                            <span className={clsx(
                              'w-2.5 h-2.5 rounded-full flex-shrink-0',
                              key === 'CONCLUIDA' && 'bg-emerald-500',
                              key === 'EM_ANDAMENTO' && 'bg-blue-500',
                              key === 'NAO_INICIADA' && 'bg-zinc-400',
                              key === 'EM_REVISAO' && 'bg-amber-500',
                              key === 'BLOQUEADA' && 'bg-red-500',
                              key === 'CANCELADA' && 'bg-zinc-300',
                            )} />
                            {cfg.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {(japPerms.canDeleteItems || japPerms.canManagePlatform) && (
                  <button
                    onClick={handleBulkDelete}
                    className={clsx(DesignTokens.button.danger, 'text-sm')}
                  >
                    <Trash2 className="w-4 h-4" />
                    Excluir
                  </button>
                )}
              </div>
            </div>
          )}
          {loading && tasks.length === 0 ? (
            <div
              className={clsx(
                DesignTokens.border.radius,
                DesignTokens.border.strong,
                'border-dashed',
                DesignTokens.border.default,
                DesignTokens.bg.secondary,
                'min-h-[240px]',
                DesignTokens.animation.transition
              )}
            >
              <LoadingView variant="embedded" message="Carregando tarefas…" className="min-h-[220px] py-8" />
            </div>
          ) : listToShow.length === 0 ? (
            <div className={clsx(DesignTokens.border.radius, DesignTokens.border.strong, "border-dashed", DesignTokens.border.default, "flex items-center justify-center", DesignTokens.bg.secondary, "min-h-[240px]", DesignTokens.animation.transition)}>
              <div className={clsx("text-center", DesignTokens.text.tertiary)}>
                <CheckSquare className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p className={clsx(DesignTokens.typography.body, DesignTokens.text.secondary, "font-medium")}>Nenhuma tarefa nesta visualização.</p>
              </div>
            </div>
          ) : (
            <ul className={DesignTokens.spacing.section}>
              {listToShow.map((task) => {
                const estaVencida = task.prazo && task.prazo.slice(0, 10) < hoje && task.status !== 'CONCLUIDA';
                const podeEditar = task.responsavelId === userId;
                const getPriorityCardStyles = () => {
                  if (estaVencida) {
                    return 'border-red-300 bg-red-50/80 hover:bg-red-50 hover:border-red-400';
                  }
                  switch (task.prioridade) {
                    case 'ALTA':
                      return 'border-red-200 bg-red-50/60 hover:bg-red-50 hover:border-red-300';
                    case 'MEDIA':
                      return 'border-amber-200 bg-amber-50/60 hover:bg-amber-50 hover:border-amber-300';
                    case 'BAIXA':
                      return 'border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50 hover:border-emerald-300';
                    default:
                      return clsx(DesignTokens.border.default, DesignTokens.bg.primary, DesignTokens.card.hover);
                  }
                };

                return (
                  <li
                    key={task.id}
                    className={clsx(
                      'flex flex-wrap items-center',
                      DesignTokens.spacing.gap,
                      DesignTokens.card.base,
                      DesignTokens.card.paddingSmall,
                      DesignTokens.animation.transition,
                      getPriorityCardStyles()
                    )}
                  >
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleSelect(task.id);
                      }}
                      className={clsx(
                        'w-5 h-5 flex-shrink-0', DesignTokens.animation.transition, DesignTokens.border.radiusSmall, 'border-2 flex items-center justify-center',
                        selectedIds.has(task.id)
                          ? 'border-zinc-900 bg-zinc-900'
                          : clsx(DesignTokens.text.muted, 'border-zinc-300 hover:border-zinc-500')
                      )}
                    >
                      {selectedIds.has(task.id) && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                    <div 
                      className="min-w-0 flex-1 cursor-pointer"
                      onClick={() => setSelectedTask(task)}
                    >
                      <p className={clsx(DesignTokens.typography.cardTitle, "truncate mb-1")}>{task.titulo}</p>
                      <div className={clsx(DesignTokens.typography.bodySmall, "space-y-0.5")}>
                        <p className={clsx("flex items-center", DesignTokens.spacing.gapSmall, "flex-wrap")}>
                          <FolderKanban className={clsx("w-3.5 h-3.5", DesignTokens.text.tertiary)} />
                          <span className={clsx(DesignTokens.text.secondary, "font-medium")}>{task.projeto?.nome ?? '—'}</span>
                          {task.milestone?.nome && (
                            <>
                              <span className={DesignTokens.text.muted}>·</span>
                              <span className={DesignTokens.text.secondary}>Milestone: {task.milestone.nome}</span>
                            </>
                          )}
                          {task.projeto?.projetoPai?.nome && (
                            <>
                              <span className={DesignTokens.text.muted}>·</span>
                              <span className={DesignTokens.text.secondary}>Projeto pai: {task.projeto.projetoPai.nome}</span>
                            </>
                          )}
                        </p>
                        <p className={clsx("flex items-center", DesignTokens.spacing.gapSmall, "flex-wrap")}>
                          <span className={DesignTokens.text.secondary}>Responsável: {task.responsavel?.name ?? '—'}</span>
                        </p>
                        {task.dataInicio && (
                          <p className={clsx("flex items-center", DesignTokens.spacing.gapSmall, DesignTokens.text.tertiary)}>
                            <Calendar className="w-3 h-3" />
                            <span>Início: {formatDateBR(task.dataInicio)}</span>
                          </p>
                        )}
                      </div>
                    </div>
                    <div className={clsx("flex items-center flex-shrink-0", DesignTokens.spacing.gapSmall)}>
                      {task.prazo && (
                        <span className={clsx(
                          'inline-flex items-center', DesignTokens.spacing.gapSmall, DesignTokens.typography.bodySmall, "font-medium px-2 py-1", DesignTokens.border.radiusSmall, DesignTokens.animation.transition,
                          estaVencida 
                            ? 'text-red-800 bg-red-100' 
                            : clsx(DesignTokens.text.secondary, DesignTokens.bg.tertiary)
                        )}>
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDateBR(task.prazo)}
                        </span>
                      )}
                      <span className={clsx(
                        'px-2.5 py-1', DesignTokens.border.radiusSmall, DesignTokens.typography.bodySmall, "font-semibold", DesignTokens.animation.transition,
                        task.prioridade === 'ALTA' && 'bg-red-100 text-red-800 border border-red-200',
                        task.prioridade === 'MEDIA' && 'bg-amber-100 text-amber-800 border border-amber-200',
                        task.prioridade === 'BAIXA' && clsx(DesignTokens.bg.tertiary, DesignTokens.text.secondary, DesignTokens.border.default)
                      )}>
                        {task.prioridade}
                      </span>
                      <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, "font-medium px-2.5 py-1", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.border.default, "capitalize")}>
                        {task.status.replace('_', ' ').toLowerCase()}
                      </span>
                      {podeEditar && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEdit(task);
                          }}
                          className={DesignTokens.button.icon}
                          title="Editar tarefa"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Modal de Detalhes da Tarefa */}
      {selectedTask && (
        <div 
          className={DesignTokens.modal.overlay}
          onClick={() => setSelectedTask(null)}
        >
          <div 
            className={DesignTokens.modal.container}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className={clsx("flex items-center justify-between", DesignTokens.modal.header)}>
              <h2 className={DesignTokens.typography.modalTitle}>{selectedTask.titulo}</h2>
              <button
                onClick={() => setSelectedTask(null)}
                className={DesignTokens.button.icon}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className={clsx(DesignTokens.modal.body, DesignTokens.spacing.section)}>
              {editMode ? (
                <>
                  <div>
                    <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Título *</label>
                    <input
                      type="text"
                      value={editForm.titulo || ''}
                      onChange={(e) => setEditForm({ ...editForm, titulo: e.target.value })}
                      className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                    />
                  </div>
                  <div>
                    <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Descrição</label>
                    <textarea
                      value={editForm.descricao || ''}
                      onChange={(e) => setEditForm({ ...editForm, descricao: e.target.value })}
                      className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "resize-none focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                      rows={4}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Status</label>
                      <select
                        value={editForm.status || ''}
                        onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                      >
                        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                          <option key={key} value={key}>{cfg.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Prioridade</label>
                      <select
                        value={editForm.prioridade || ''}
                        onChange={(e) => setEditForm({ ...editForm, prioridade: e.target.value as 'BAIXA' | 'MEDIA' | 'ALTA' })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                      >
                        {Object.entries(PRIORITY_CONFIG).map(([key, cfg]) => (
                          <option key={key} value={key}>{cfg.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Data de Início</label>
                      <input
                        type="date"
                        value={editForm.dataInicio || ''}
                        onChange={(e) => setEditForm({ ...editForm, dataInicio: e.target.value })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                      />
                    </div>
                    <div>
                      <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Prazo</label>
                      <input
                        type="date"
                        value={editForm.prazo || ''}
                        onChange={(e) => setEditForm({ ...editForm, prazo: e.target.value })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>
                      Projeto *
                    </label>
                    <SearchableDropdown
                      options={projects.map((p) => ({ id: p.id, nome: p.nome }))}
                      value={editForm.projetoId || null}
                      onChange={(value) => {
                        setEditForm({ 
                          ...editForm, 
                          projetoId: value || undefined,
                        });
                      }}
                      placeholder="Selecione o projeto"
                      required
                    />
                  </div>
                  <div className={DesignTokens.modal.footer}>
                    <button
                      onClick={handleCancelEdit}
                      className={DesignTokens.button.secondary}
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleSaveEdit}
                      disabled={!editForm.titulo}
                      className={clsx(DesignTokens.button.primary, "disabled:opacity-50 disabled:cursor-not-allowed")}
                    >
                      Salvar
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Descrição */}
                  <div>
                    <h3 className={clsx(DesignTokens.typography.sectionTitle, "mb-2")}>Descrição</h3>
                    {selectedTask.descricao ? (
                      <p className={clsx(DesignTokens.typography.bodySecondary, "leading-relaxed")}>{selectedTask.descricao}</p>
                    ) : (
                      <p className={clsx(DesignTokens.typography.bodySecondary, DesignTokens.text.muted, "italic")}>Sem descrição</p>
                    )}
                  </div>

                  {/* Informações principais */}
                  <div className="grid grid-cols-2 gap-6">
                    <div className={DesignTokens.spacing.section}>
                      <div className={clsx("flex items-center", DesignTokens.spacing.gapSmall)}>
                        <div className={clsx('p-2', DesignTokens.border.radiusSmall, STATUS_CONFIG[selectedTask.status]?.bg || DesignTokens.bg.tertiary)}>
                          <CheckSquare className={clsx('h-5 w-5', STATUS_CONFIG[selectedTask.status]?.color || DesignTokens.text.secondary)} />
                        </div>
                        <div>
                          <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Status</p>
                          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>
                            {STATUS_CONFIG[selectedTask.status]?.label || selectedTask.status.replace('_', ' ')}
                          </p>
                        </div>
                      </div>
                      <div className={clsx("flex items-center", DesignTokens.spacing.gapSmall)}>
                        <div className={clsx("p-2", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)}>
                          <Flag className={clsx('h-5 w-5', PRIORITY_CONFIG[selectedTask.prioridade]?.color || DesignTokens.text.secondary)} />
                        </div>
                        <div>
                          <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Prioridade</p>
                          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>
                            {PRIORITY_CONFIG[selectedTask.prioridade]?.label || selectedTask.prioridade}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className={DesignTokens.spacing.section}>
                      <div className={clsx("flex items-center", DesignTokens.spacing.gapSmall)}>
                        <div className={clsx("p-2", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)}>
                          <Calendar className={clsx("h-5 w-5", DesignTokens.text.tertiary)} />
                        </div>
                        <div>
                          <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Prazo</p>
                          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>
                            {selectedTask.prazo 
                              ? formatDateBR(selectedTask.prazo)
                              : '—'}
                          </p>
                        </div>
                      </div>
                      <div className={clsx("flex items-center", DesignTokens.spacing.gapSmall)}>
                        <div className={clsx("p-2", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)}>
                          <Users className={clsx("h-5 w-5", DesignTokens.text.tertiary)} />
                        </div>
                        <div>
                          <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Responsável</p>
                          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>{selectedTask.responsavel?.name ?? '—'}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Datas */}
                  {selectedTask.dataInicio && (
                    <div className="grid grid-cols-2 gap-4">
                      <div className={clsx("flex items-center", DesignTokens.spacing.gapSmall)}>
                        <div className={clsx("p-2", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)}>
                          <Calendar className={clsx("h-5 w-5", DesignTokens.text.tertiary)} />
                        </div>
                        <div>
                          <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Data de Início</p>
                          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>
                            {formatDateBR(selectedTask.dataInicio)}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Projeto e hierarquia */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3">
                      <div className={clsx("p-2", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)}>
                        <FolderKanban className={clsx("h-5 w-5", DesignTokens.text.tertiary)} />
                      </div>
                      <div>
                        <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Projeto</p>
                        <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>{selectedTask.projeto?.nome ?? '—'}</p>
                      </div>
                    </div>
                    {selectedTask.milestone?.nome && (
                      <div className="flex items-center gap-3">
                        <div className={clsx("p-2", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)}>
                          <FolderKanban className={clsx("h-5 w-5", DesignTokens.text.tertiary)} />
                        </div>
                        <div>
                          <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Milestone</p>
                          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>{selectedTask.milestone.nome}</p>
                        </div>
                      </div>
                    )}
                    {selectedTask.projeto?.projetoPai?.nome && (
                      <div className="flex items-center gap-3">
                        <div className={clsx("p-2", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)}>
                          <FolderKanban className={clsx("h-5 w-5", DesignTokens.text.tertiary)} />
                        </div>
                        <div>
                          <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Projeto Pai</p>
                          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>{selectedTask.projeto.projetoPai.nome}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Tags */}
                  {selectedTask.tags && selectedTask.tags.length > 0 && (
                    <div>
                      <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary, "mb-2")}>Tags</p>
                      <div className={clsx("flex flex-wrap", DesignTokens.spacing.gapSmall)}>
                        {selectedTask.tags.map((tag) => (
                          <span 
                            key={tag} 
                            className={clsx("inline-flex items-center", DesignTokens.spacing.gapSmall, "px-2.5 py-1", DesignTokens.bg.tertiary, DesignTokens.text.secondary, DesignTokens.border.radiusSmall, DesignTokens.typography.bodySmall, "font-medium", DesignTokens.border.default)}
                          >
                            <Tag className="h-3 w-3" />
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Data de criação */}
                  {selectedTask.criadoEm && (
                    <div className={clsx("pt-4", DesignTokens.border.default, "border-t")}>
                      <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>
                        Criada em {formatDateBR(selectedTask.criadoEm)}
                      </p>
                    </div>
                  )}

                  {/* Botões de ação - Agrupados */}
                  <div className="pt-4 border-t border-zinc-200">
                    <div className={clsx("flex flex-nowrap items-center justify-center overflow-x-auto", DesignTokens.spacing.gapSmall)}>
                      {selectedTask.responsavelId === userId && (
                        <>
                          <button
                            onClick={() => handleEdit(selectedTask)}
                            className={clsx(DesignTokens.button.secondary, "whitespace-nowrap flex-shrink-0")}
                          >
                            <Edit className="h-4 w-4" />
                            Editar
                          </button>
                          {selectedTask.status !== 'CONCLUIDA' && (
                            <button
                              onClick={() => {
                                handleMarkComplete(selectedTask.id);
                                setSelectedTask(null);
                              }}
                              className={clsx("inline-flex items-center", DesignTokens.spacing.gapSmall, "px-4 py-2", DesignTokens.border.radius, "bg-emerald-600", DesignTokens.text.white, DesignTokens.typography.body, "font-medium hover:bg-emerald-700", DesignTokens.animation.transition, "whitespace-nowrap flex-shrink-0")}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              Concluir
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Nova Tarefa */}
      {showNewTaskModal && (
        <NewTaskModal
          onClose={() => setShowNewTaskModal(false)}
          onSave={handleCreateTask}
          projects={projects}
          teamMembers={teamMembers}
        />
      )}

      {/* Modal de Filtros */}
      {showFilterModal && (
        <div 
          className={DesignTokens.modal.overlay}
          onClick={() => setShowFilterModal(false)}
        >
          <div 
            className={clsx(DesignTokens.modal.container, "max-w-lg relative")}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowFilterModal(false)}
              className={clsx(DesignTokens.button.icon, "absolute top-1 right-4 z-10")}
            >
              <X className="h-5 w-5" />
            </button>
            <div className={clsx(DesignTokens.modal.body, "space-y-4")}>
              <div>
                <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Status</label>
                <select
                  value={filters.status || ''}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                >
                  <option value="">Todos</option>
                  {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                    <option key={key} value={key}>{cfg.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Prioridade</label>
                <select
                  value={filters.prioridade || ''}
                  onChange={(e) => setFilters({ ...filters, prioridade: e.target.value || undefined })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                >
                  <option value="">Todas</option>
                  {Object.entries(PRIORITY_CONFIG).map(([key, cfg]) => (
                    <option key={key} value={key}>{cfg.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Projeto</label>
                <select
                  value={filters.projetoId || ''}
                  onChange={(e) => setFilters({ ...filters, projetoId: e.target.value || undefined })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                >
                  <option value="">Todos</option>
                  {projects.map((projeto) => (
                    <option key={projeto.id} value={projeto.id}>{projeto.nome}</option>
                  ))}
                </select>
              </div>
              
              <div className={clsx("pt-2", DesignTokens.border.default, "border-t")}>
                <p className={clsx(DesignTokens.typography.label, "mb-3")}>Período de Execução</p>
                <div className={clsx("grid grid-cols-2", DesignTokens.spacing.gapSmall)}>
                  <div>
                    <label className={clsx(DesignTokens.typography.label, DesignTokens.text.secondary, "mb-1 block")}>Data de Início (de)</label>
                    <input
                      type="date"
                      value={filters.dataInicio || ''}
                      onChange={(e) => setFilters({ ...filters, dataInicio: e.target.value || undefined })}
                      className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                    />
                  </div>
                  <div>
                    <label className={clsx(DesignTokens.typography.label, DesignTokens.text.secondary, "mb-1 block")}>Data de Fim (até)</label>
                    <input
                      type="date"
                      value={filters.dataFim || ''}
                      onChange={(e) => setFilters({ ...filters, dataFim: e.target.value || undefined })}
                      className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                    />
                  </div>
                </div>
              </div>
              
              <div className={clsx("pt-2", DesignTokens.border.default, "border-t")}>
                <p className={clsx(DesignTokens.typography.label, "mb-3")}>Prazo</p>
                <div className={clsx("grid grid-cols-2", DesignTokens.spacing.gapSmall)}>
                  <div>
                    <label className={clsx(DesignTokens.typography.label, DesignTokens.text.secondary, "mb-1 block")}>Prazo (de)</label>
                    <input
                      type="date"
                      value={filters.prazoInicio || ''}
                      onChange={(e) => setFilters({ ...filters, prazoInicio: e.target.value || undefined })}
                      className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                    />
                  </div>
                  <div>
                    <label className={clsx(DesignTokens.typography.label, DesignTokens.text.secondary, "mb-1 block")}>Prazo (até)</label>
                    <input
                      type="date"
                      value={filters.prazoFim || ''}
                      onChange={(e) => setFilters({ ...filters, prazoFim: e.target.value || undefined })}
                      className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                    />
                  </div>
                </div>
              </div>
              
              <div className={DesignTokens.modal.footer}>
                <button
                  onClick={handleClearFilters}
                  className={DesignTokens.button.secondary}
                >
                  Limpar
                </button>
                <button
                  onClick={() => setShowFilterModal(false)}
                  className={DesignTokens.button.primary}
                >
                  Aplicar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

// Componente de Dropdown Pesquisável
interface SearchableDropdownProps {
  options: Array<{ id: string; nome: string }>;
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder: string;
  required?: boolean;
  disabled?: boolean;
}

const SearchableDropdown: React.FC<SearchableDropdownProps> = ({
  options,
  value,
  onChange,
  placeholder,
  required = false,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.id === value);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter((opt) =>
    opt.nome.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelect = (option: { id: string; nome: string }) => {
    onChange(option.id);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleClear = () => {
    onChange(null);
    setSearchTerm('');
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={clsx(
          'w-full', DesignTokens.border.radius, DesignTokens.border.default, 'px-3 py-2', DesignTokens.typography.body, 'text-left flex items-center justify-between',
          'focus:outline-none focus:ring-2 focus:ring-zinc-400',
          disabled ? clsx(DesignTokens.bg.tertiary, 'cursor-not-allowed') : clsx(DesignTokens.bg.primary, 'hover:border-zinc-400'),
          required && !value && 'border-red-300 bg-red-50'
        )}
      >
        <span className={clsx('truncate', !selectedOption && DesignTokens.text.muted)}>
          {selectedOption ? selectedOption.nome : placeholder}
        </span>
        <div className={clsx("flex items-center flex-shrink-0", DesignTokens.spacing.gapSmall)}>
          {selectedOption && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleClear();
              }}
              className={clsx("p-0.5", DesignTokens.border.radiusSmall, "hover:bg-zinc-100", DesignTokens.text.muted, "hover:text-zinc-600")}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown className={clsx('h-4 w-4', DesignTokens.text.muted, DesignTokens.animation.transition, 'transition-transform', isOpen && 'rotate-180')} />
        </div>
      </button>

      {isOpen && (
        <div className={clsx("absolute z-50 w-full mt-1", DesignTokens.bg.primary, DesignTokens.border.default, DesignTokens.border.radius, "shadow-lg max-h-60 overflow-hidden")}>
          <div className={clsx("p-2", DesignTokens.border.default)}>
            <div className="relative">
              <Search className={clsx("absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4", DesignTokens.text.muted)} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar..."
                className={clsx("w-full pl-8 pr-3 py-1.5", DesignTokens.typography.body, DesignTokens.border.default, DesignTokens.border.radiusSmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                autoFocus
              />
            </div>
          </div>
          <div className="overflow-y-auto max-h-48">
            {filteredOptions.length === 0 ? (
              <div className={clsx("p-3", DesignTokens.typography.body, DesignTokens.text.tertiary, "text-center")}>Nenhum resultado encontrado</div>
            ) : (
              filteredOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelect(option)}
                  className={clsx(
                    'w-full px-3 py-2', DesignTokens.typography.body, 'text-left', DesignTokens.bg.secondary, 'hover:bg-zinc-50', DesignTokens.animation.transition,
                    value === option.id && clsx(DesignTokens.bg.tertiary, 'font-medium')
                  )}
                >
                  {option.nome}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface NewTaskModalProps {
  onClose: () => void;
  onSave: (task: Partial<TaskListItem>) => void;
  projects: { id: string; nome: string; codigoInterno: string }[];
  teamMembers: { id: string; name: string | null }[];
}

const NewTaskModal: React.FC<NewTaskModalProps> = ({ onClose, onSave, projects, teamMembers }) => {
  const [form, setForm] = useState<Partial<TaskListItem> & { responsavelIdForm?: string }>({
    titulo: '',
    descricao: '',
    status: 'NAO_INICIADA',
    prioridade: 'MEDIA',
    prazo: null,
    dataInicio: null,
    projetoId: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titulo || !form.projetoId) return;
    
    onSave({
      ...form,
    });
  };

  return (
    <div 
      className={DesignTokens.modal.overlay}
      onClick={onClose}
    >
      <div 
        className={DesignTokens.modal.container}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={clsx("flex items-center justify-between", DesignTokens.modal.header)}>
          <h2 className={DesignTokens.typography.modalTitle}>Nova Tarefa</h2>
          <button
            onClick={onClose}
            className={DesignTokens.button.icon}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className={clsx(DesignTokens.modal.body, "space-y-4")}>
          <div>
            <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Título *</label>
            <input
              type="text"
              value={form.titulo || ''}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
              required
            />
          </div>
          <div>
            <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Descrição</label>
            <textarea
              value={form.descricao || ''}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
              className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "resize-none focus:outline-none focus:ring-2 focus:ring-zinc-400")}
              rows={4}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Status</label>
              <select
                value={form.status || 'NAO_INICIADA'}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
              >
                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                  <option key={key} value={key}>{cfg.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Prioridade</label>
              <select
                value={form.prioridade || 'MEDIA'}
                onChange={(e) => setForm({ ...form, prioridade: e.target.value as 'BAIXA' | 'MEDIA' | 'ALTA' })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
              >
                {Object.entries(PRIORITY_CONFIG).map(([key, cfg]) => (
                  <option key={key} value={key}>{cfg.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Data de Início</label>
              <input
                type="date"
                value={form.dataInicio || ''}
                onChange={(e) => setForm({ ...form, dataInicio: e.target.value || null })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
              />
            </div>
            <div>
              <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Prazo</label>
              <input
                type="date"
                value={form.prazo || ''}
                onChange={(e) => setForm({ ...form, prazo: e.target.value || null })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
              />
            </div>
          </div>
          <div>
            <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>
              Projeto *
            </label>
            <SearchableDropdown
              options={projects.map((p) => ({ id: p.id, nome: p.nome }))}
              value={form.projetoId || null}
              onChange={(value) => {
                setForm({ 
                  ...form, 
                  projetoId: value || undefined,
                });
              }}
              placeholder="Selecione o projeto"
              required
            />
          </div>
          <div>
            <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Responsável</label>
            <select
              value={form.responsavelIdForm || ''}
              onChange={(e) => setForm({ ...form, responsavelIdForm: e.target.value || undefined, responsavelId: e.target.value || null })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
            >
              <option value="">Selecione...</option>
              {teamMembers.map((r) => (
                <option key={r.id} value={r.id}>{r.name ?? '—'}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Tags (separadas por vírgula)</label>
            <input
              type="text"
              value={form.tags?.join(', ') || ''}
              onChange={(e) => setForm({ ...form, tags: e.target.value ? e.target.value.split(',').map(t => t.trim()) : [] })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
              placeholder="Ex: frontend, urgente, bug"
            />
          </div>
          <div className={DesignTokens.modal.footer}>
            <button
              type="button"
              onClick={onClose}
              className={DesignTokens.button.secondary}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!form.titulo || !form.projetoId}
              className={clsx(DesignTokens.button.primary, "disabled:opacity-50 disabled:cursor-not-allowed")}
            >
              Criar Tarefa
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
