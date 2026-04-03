import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  Plus, Search, Filter, LayoutGrid, List, CheckCircle, Circle, Clock, AlertCircle, Lock, 
  MoreHorizontal, Calendar, X, ChevronDown, Eye, Pencil, Trash2, FileText, Users, Paperclip,
  MessageSquare, Send, Download, Upload, UserPlus, ChevronRight, Hash, Tag, Flag, Maximize2, Minimize2, History,
  CheckSquare, User, ArrowDownUp, ArrowUpNarrowWide, ArrowDownWideNarrow, Layers, RefreshCw, Loader2
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { DesignTokens } from '@/constants/designTokens';
import type { JapTask, JapProjectMember } from '@/types/japstation';
import { formatDateBR, parseDateSafe } from '@/utils/formatDate';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { tasksService } from '@/services/tasks.service';
import { filesService, type JapFileItem } from '@/services/files.service';
import {
  savePersistedTasksRaw,
  japTasksToPersistedShape,
} from '@/utils/japstationProjectTasksStorage';

const STYLES = {
  section: clsx(DesignTokens.border.radiusLarge, 'border-0', DesignTokens.bg.primary, DesignTokens.card.padding, 'shadow-xl', DesignTokens.animation.transition),
  sectionTitle: clsx(DesignTokens.typography.sectionTitle, DesignTokens.text.primary, 'mb-4'),
  label: clsx(DesignTokens.typography.label, DesignTokens.text.tertiary),
  body: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'leading-relaxed'),
  muted: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary),
  small: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary),
  input: clsx(DesignTokens.form.control, DesignTokens.typography.bodySmall),
};

type TaskStatus = 'NAO_INICIADA' | 'EM_ANDAMENTO' | 'EM_REVISAO' | 'BLOQUEADA' | 'CONCLUIDA';
type TaskPriority = 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA';
type ViewMode = 'lista' | 'board';
type DetailTab = 'detalhes' | 'notas' | 'arquivos' | 'pessoas';

type Relevancia = 'ALTA' | 'MEDIA' | 'BAIXA';

interface TaskNote {
  id: string;
  content: string;
  author: string;
  createdAt: string;
  relevancia: Relevancia;
}

interface TaskFile {
  id: string;
  name: string;
  size: string;
  type: string;
  uploadedBy: string;
  uploadedAt: string;
}

function japFileToTaskFile(j: JapFileItem): TaskFile {
  return {
    id: j.id,
    name: j.nome,
    size: j.tamanho ?? '—',
    type: j.tipo,
    uploadedBy: j.autor?.name ?? '—',
    uploadedAt: j.criadoEm.split('T')[0],
  };
}

function isPreviewableImage(nome: string, tipo: string): boolean {
  if (tipo === 'imagem') return true;
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(nome);
}

function isPreviewablePdf(nome: string): boolean {
  return /\.pdf$/i.test(nome);
}

interface TaskMember {
  id: string;
  name: string;
  role: string;
  avatar?: string;
  picture?: string | null;
}

interface Task {
  id: string;
  numero: number;
  titulo: string;
  descricao?: string;
  status: TaskStatus;
  prioridade: TaskPriority;
  prazo?: string;
  responsavel?: { id: string; name: string };
  /** Quem criou a tarefa (para filtros “criadas por mim” / delegação) */
  criadoPorId: string;
  tags?: string[];
  notas?: TaskNote[];
  arquivos?: TaskFile[];
  membros?: TaskMember[];
  createdAt: string;
}

const STATUS_CONFIG: Record<TaskStatus, { label: string; icon: React.ElementType; color: string; bg: string; border: string; columnBg: string }> = {
  NAO_INICIADA: { label: 'Não iniciada', icon: Circle, color: 'text-zinc-600', bg: 'bg-zinc-100', border: 'border-zinc-300', columnBg: 'bg-zinc-100/60' },
  EM_ANDAMENTO: { label: 'Em andamento', icon: Clock, color: 'text-blue-600', bg: 'bg-blue-100', border: 'border-blue-300', columnBg: 'bg-blue-50/80' },
  EM_REVISAO: { label: 'Em revisão', icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-100', border: 'border-amber-300', columnBg: 'bg-amber-50/80' },
  BLOQUEADA: { label: 'Bloqueada', icon: Lock, color: 'text-red-600', bg: 'bg-red-100', border: 'border-red-300', columnBg: 'bg-red-50/80' },
  CONCLUIDA: { label: 'Concluída', icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-100', border: 'border-emerald-300', columnBg: 'bg-emerald-50/80' },
};

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; variant: 'neutral' | 'default' | 'warning' | 'danger'; color: string }> = {
  BAIXA: { label: 'Baixa', variant: 'neutral', color: 'text-zinc-500' },
  MEDIA: { label: 'Média', variant: 'default', color: 'text-blue-600' },
  ALTA: { label: 'Alta', variant: 'warning', color: 'text-amber-600' },
  CRITICA: { label: 'Urgente', variant: 'danger', color: 'text-red-600' },
};

const KANBAN_COLUMNS: TaskStatus[] = ['NAO_INICIADA', 'EM_ANDAMENTO', 'EM_REVISAO', 'BLOQUEADA', 'CONCLUIDA'];

/** Ordem fixa para ordenar por status (alinhada ao fluxo do board) */
const STATUS_SORT_INDEX: Record<TaskStatus, number> = {
  NAO_INICIADA: 0,
  EM_ANDAMENTO: 1,
  EM_REVISAO: 2,
  BLOQUEADA: 3,
  CONCLUIDA: 4,
};

const PRIORITY_SORT_INDEX: Record<TaskPriority, number> = {
  BAIXA: 0,
  MEDIA: 1,
  ALTA: 2,
  CRITICA: 3,
};

type ListSortColumn = 'numero' | 'status' | 'prioridade' | 'responsavel' | 'prazo';

function compareTasksForListSort(
  a: Task,
  b: Task,
  column: ListSortColumn,
  direction: 'asc' | 'desc'
): number {
  const m = direction === 'asc' ? 1 : -1;
  switch (column) {
    case 'numero':
      return m * (a.numero - b.numero);
    case 'status':
      return m * (STATUS_SORT_INDEX[a.status] - STATUS_SORT_INDEX[b.status]);
    case 'prioridade':
      return m * (PRIORITY_SORT_INDEX[a.prioridade] - PRIORITY_SORT_INDEX[b.prioridade]);
    case 'responsavel': {
      const na = a.responsavel?.name ?? '\uffff';
      const nb = b.responsavel?.name ?? '\uffff';
      return m * na.localeCompare(nb, 'pt-BR', { sensitivity: 'base' });
    }
    case 'prazo': {
      const ta = a.prazo ? new Date(a.prazo + 'T12:00:00').getTime() : Number.NaN;
      const tb = b.prazo ? new Date(b.prazo + 'T12:00:00').getTime() : Number.NaN;
      if (Number.isNaN(ta) && Number.isNaN(tb)) return 0;
      if (Number.isNaN(ta)) return 1 * m;
      if (Number.isNaN(tb)) return -1 * m;
      return m * (ta - tb);
    }
    default:
      return 0;
  }
}

function isPrazoVencido(t: Task): boolean {
  if (!t.prazo || t.status === 'CONCLUIDA') return false;
  const taskDate = parseDateSafe(t.prazo);
  if (!taskDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  taskDate.setHours(0, 0, 0, 0);
  return taskDate < today;
}


function nextNumeroFromTasks(ts: Task[]): number {
  if (!ts.length) return 1;
  return Math.max(...ts.map((t) => t.numero)) + 1;
}


interface TarefasTabProps {
  projectId: string;
  /** Tarefas vindas da API/mock quando ainda não há cópia local */
  seedJapTasks?: JapTask[] | null;
  members?: JapProjectMember[];
  onShowHistory?: () => void;
}

type FilterTabId = 'todas' | 'minhas' | 'criadas' | 'vencidas' | 'delegadas-para' | 'delegadas-por';

export function TarefasTab({ projectId, seedJapTasks, members = [], onShowHistory }: TarefasTabProps) {
  const { user } = useAuthGuard();
  const currentUserId = user?.id ?? '';

  const responsaveis = useMemo(() =>
    members.map((m) => ({ id: m.userId, name: m.user?.name ?? 'Membro' })),
    [members]
  );

  const [searchParams] = useSearchParams();
  const responsavelFilter = searchParams.get('responsavel');
  const statusFilter = searchParams.get('status');
  
  const [view, setView] = useState<ViewMode>('lista');
  const [search, setSearch] = useState('');
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [nextNumero, setNextNumero] = useState(1);
  /** Padrão: todas as demandas do projeto (visão completa). Outras pills refinam. */
  const [activeFilterTab, setActiveFilterTab] = useState<FilterTabId>('todas');
  /** Uma coluna ativa; só dois estados: asc ↔ desc (alterna a cada clique na mesma coluna) */
  const [listSort, setListSort] = useState<{
    column: ListSortColumn;
    direction: 'asc' | 'desc';
  }>({ column: 'numero', direction: 'asc' });

  // Filtros
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [filterStatus, setFilterStatus] = useState<TaskStatus | 'TODOS'>('TODOS');
  const [filterPriority, setFilterPriority] = useState<TaskPriority | 'TODOS'>('TODOS');
  const [filterResponsavel, setFilterResponsavel] = useState<string | 'TODOS'>('TODOS');
  const [filterData, setFilterData] = useState<string>('TODAS'); // 'TODAS', 'HOJE', 'ESTA_SEMANA', 'ESTE_MES', 'VENCIDAS', 'FUTURAS', 'RANGE'
  const [filterDataInicio, setFilterDataInicio] = useState<string>('');
  const [filterDataFim, setFilterDataFim] = useState<string>('');

  // Carregar tarefas da API
  const loadTasks = useCallback(() => {
    setLoadingTasks(true);
    tasksService.listar({ projetoId: projectId })
      .then((res) => {
        const apiTasks = (res.data as any).data ?? [];
        const converted = japTasksToPersistedShape(apiTasks) as Task[];
        const numbered = converted.map((t, i) => ({ ...t, numero: i + 1 }));
        setTasks(numbered);
        setNextNumero(numbered.length + 1);
        // Manter localStorage sincronizado para Visão Geral
        savePersistedTasksRaw(projectId, numbered);
      })
      .catch(() => {
        // Fallback para seed do projeto
        if (seedJapTasks && seedJapTasks.length > 0) {
          const fallback = (japTasksToPersistedShape(seedJapTasks) as Task[]).map((t, i) => ({ ...t, numero: i + 1 }));
          setTasks(fallback);
          setNextNumero(fallback.length + 1);
          savePersistedTasksRaw(projectId, fallback);
        }
      })
      .finally(() => setLoadingTasks(false));
  }, [projectId, seedJapTasks]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // Persistir alterações para a Visão Geral e outras abas reagirem
  useEffect(() => {
    savePersistedTasksRaw(projectId, tasks);
  }, [projectId, tasks]);

  // Aplicar filtros da URL quando vierem
  useEffect(() => {
    if (responsavelFilter) {
      setFilterResponsavel(responsavelFilter);
    }
    if (statusFilter) {
      setFilterStatus(statusFilter as TaskStatus);
    }
  }, [responsavelFilter, statusFilter]);

  // Menu de ações
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Modal nova tarefa
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [newTaskStatus, setNewTaskStatus] = useState<TaskStatus>('NAO_INICIADA');
  const [newTask, setNewTask] = useState({
    titulo: '',
    descricao: '',
    prioridade: 'MEDIA' as TaskPriority,
    prazo: '',
    responsavelId: '',
    tags: '',
  });

  // Painel de detalhes da tarefa
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('detalhes');
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({
    titulo: '',
    descricao: '',
    status: 'NAO_INICIADA' as TaskStatus,
    prioridade: 'MEDIA' as TaskPriority,
    prazo: '',
    responsavelId: '',
    tags: '',
  });

  // Notas
  const [newNote, setNewNote] = useState('');
  const [newNoteRelevancia, setNewNoteRelevancia] = useState<Relevancia | ''>('');

  // Arquivos (anexos da tarefa — API)
  const [taskAttachments, setTaskAttachments] = useState<JapFileItem[]>([]);
  const [taskAttachmentsLoading, setTaskAttachmentsLoading] = useState(false);
  const [taskAttachmentsUploading, setTaskAttachmentsUploading] = useState(false);
  const [arquivosDragActive, setArquivosDragActive] = useState(false);
  const [attachmentPreview, setAttachmentPreview] = useState<{ file: JapFileItem; url: string } | null>(null);
  const taskAttachmentInputRef = useRef<HTMLInputElement>(null);
  const uploadAttachmentsLockRef = useRef(false);

  useEffect(() => {
    if (!selectedTask || detailTab !== 'arquivos') return;
    const taskId = selectedTask.id;
    let cancelled = false;
    setTaskAttachmentsLoading(true);
    filesService
      .listar(projectId, { taskId })
      .then((files) => {
        if (cancelled) return;
        setTaskAttachments(files);
        const mapped = files.map(japFileToTaskFile);
        setSelectedTask((p) => (p && p.id === taskId ? { ...p, arquivos: mapped } : p));
        setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, arquivos: mapped } : t)));
      })
      .catch(() => {
        if (!cancelled) toast.error('Erro ao carregar anexos');
      })
      .finally(() => {
        if (!cancelled) setTaskAttachmentsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedTask?.id, detailTab, projectId]);

  // Membros (selecionar na lista + confirmar com Salvar — evita vários POST ao clicar no nome)
  const [showAddMember, setShowAddMember] = useState(false);
  const [pendingAddMemberIds, setPendingAddMemberIds] = useState<string[]>([]);
  const [savingCollaborator, setSavingCollaborator] = useState(false);

  useEffect(() => {
    setShowAddMember(false);
    setPendingAddMemberIds([]);
  }, [selectedTask?.id]);

  // Modo expandido (fullscreen)
  const [isExpanded, setIsExpanded] = useState(false);

  // Estatísticas
  const stats = useMemo(() => {
    const total = tasks.length;
    const concluidas = tasks.filter(t => t.status === 'CONCLUIDA').length;
    const emAndamento = tasks.filter(t => t.status === 'EM_ANDAMENTO').length;
    const bloqueadas = tasks.filter(t => t.status === 'BLOQUEADA').length;
    const atrasadas = tasks.filter((t) => isPrazoVencido(t)).length;
    return { total, concluidas, emAndamento, bloqueadas, atrasadas };
  }, [tasks]);

  const filterCounts = useMemo(() => {
    const minhas = tasks.filter(
      (t) => t.responsavel?.id === currentUserId && t.status !== 'CONCLUIDA'
    ).length;
    const criadas = tasks.filter((t) => t.criadoPorId === currentUserId).length;
    const vencidas = tasks.filter((t) => isPrazoVencido(t)).length;
    const delegadasPara = tasks.filter(
      (t) =>
        t.responsavel?.id === currentUserId &&
        t.criadoPorId !== currentUserId &&
        t.status !== 'CONCLUIDA'
    ).length;
    const delegadasPor = tasks.filter(
      (t) =>
        t.criadoPorId === currentUserId &&
        t.responsavel?.id != null &&
        t.responsavel.id !== currentUserId &&
        t.status !== 'CONCLUIDA'
    ).length;
    return { minhas, criadas, vencidas, delegadasPara, delegadasPor };
  }, [tasks]);

  /** Card principal da aba — definido cedo para renderContent / modo expandido */
  const containerClass = `rounded-3xl ${DesignTokens.bg.primary} ${DesignTokens.card.padding} lg:${DesignTokens.card.paddingLarge} shadow-dashboard-container ${DesignTokens.animation.transition}`;

  const hasActiveFilters = filterStatus !== 'TODOS' || filterPriority !== 'TODOS' || filterResponsavel !== 'TODOS' || filterData !== 'TODAS';

  /** Primeiro: pill da barra (todas, minhas, criadas, vencidas, …) */
  const tabFilteredTasks = useMemo(() => {
    switch (activeFilterTab) {
      case 'todas':
        return tasks;
      case 'minhas':
        return tasks.filter(
          (t) => t.responsavel?.id === currentUserId && t.status !== 'CONCLUIDA'
        );
      case 'criadas':
        return tasks.filter((t) => t.criadoPorId === currentUserId);
      case 'vencidas':
        return tasks.filter((t) => isPrazoVencido(t));
      case 'delegadas-para':
        return tasks.filter(
          (t) =>
            t.responsavel?.id === currentUserId &&
            t.criadoPorId !== currentUserId &&
            t.status !== 'CONCLUIDA'
        );
      case 'delegadas-por':
        return tasks.filter(
          (t) =>
            t.criadoPorId === currentUserId &&
            t.responsavel?.id != null &&
            t.responsavel.id !== currentUserId &&
            t.status !== 'CONCLUIDA'
        );
      default:
        return tasks;
    }
  }, [tasks, activeFilterTab]);

  const filteredTasks = useMemo(() => {
    return tabFilteredTasks.filter((t) => {
      const matchSearch =
        t.titulo.toLowerCase().includes(search.toLowerCase()) ||
        t.descricao?.toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === 'TODOS' || t.status === filterStatus;
      const matchPriority = filterPriority === 'TODOS' || t.prioridade === filterPriority;
      const matchResponsavel =
        filterResponsavel === 'TODOS' || t.responsavel?.id === filterResponsavel;

      let matchData = true;
      if (filterData !== 'TODAS' && t.prazo) {
        const taskDate = parseDateSafe(t.prazo) ?? new Date(t.prazo);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        switch (filterData) {
          case 'HOJE':
            matchData = taskDate.toDateString() === today.toDateString();
            break;
          case 'ESTA_SEMANA': {
            const weekStart = new Date(today);
            weekStart.setDate(today.getDate() - today.getDay());
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6);
            matchData = taskDate >= weekStart && taskDate <= weekEnd;
            break;
          }
          case 'ESTE_MES':
            matchData =
              taskDate.getMonth() === today.getMonth() &&
              taskDate.getFullYear() === today.getFullYear();
            break;
          case 'VENCIDAS':
            matchData = taskDate < today && t.status !== 'CONCLUIDA';
            break;
          case 'FUTURAS':
            matchData = taskDate > today;
            break;
          case 'RANGE':
            if (filterDataInicio && filterDataFim) {
              const inicio = new Date(filterDataInicio);
              const fim = new Date(filterDataFim);
              fim.setHours(23, 59, 59, 999);
              matchData = taskDate >= inicio && taskDate <= fim;
            } else if (filterDataInicio) {
              const inicio = new Date(filterDataInicio);
              matchData = taskDate >= inicio;
            } else if (filterDataFim) {
              const fim = new Date(filterDataFim);
              fim.setHours(23, 59, 59, 999);
              matchData = taskDate <= fim;
            }
            break;
          default:
            matchData = true;
        }
      } else if (filterData !== 'TODAS' && !t.prazo) {
        matchData = false;
      }

      return matchSearch && matchStatus && matchPriority && matchResponsavel && matchData;
    });
  }, [
    tabFilteredTasks,
    search,
    filterStatus,
    filterPriority,
    filterResponsavel,
    filterData,
    filterDataInicio,
    filterDataFim,
  ]);

  /** Lista em tabela: ordenação por coluna (dois sentidos apenas) */
  const sortedTasksForList = useMemo(() => {
    const list = [...filteredTasks];
    list.sort((a, b) =>
      compareTasksForListSort(a, b, listSort.column, listSort.direction)
    );
    return list;
  }, [filteredTasks, listSort.column, listSort.direction]);

  const tasksByStatus = useMemo(
    () =>
      KANBAN_COLUMNS.reduce((acc, status) => {
        acc[status] = filteredTasks.filter((t) => t.status === status);
        return acc;
      }, {} as Record<TaskStatus, Task[]>),
    [filteredTasks]
  );

  const listSectionTitle = useMemo(() => {
    switch (activeFilterTab) {
      case 'todas':
        return 'Todas as tarefas';
      case 'minhas':
        return 'Minhas tarefas';
      case 'criadas':
        return 'Criadas por mim';
      case 'vencidas':
        return 'Prazos vencidos';
      case 'delegadas-para':
        return 'Delegadas para mim';
      case 'delegadas-por':
        return 'Delegadas por mim';
      default:
        return 'Tarefas';
    }
  }, [activeFilterTab]);

  const handleListSortClick = (column: ListSortColumn) => {
    setListSort((prev) => {
      if (prev.column === column) {
        return { column, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { column, direction: 'asc' };
    });
  };

  const clearFilters = () => {
    setFilterStatus('TODOS');
    setFilterPriority('TODOS');
    setFilterResponsavel('TODOS');
    setFilterData('TODAS');
    setFilterDataInicio('');
    setFilterDataFim('');
  };

  const createTaskLockRef = useRef(false);
  const [creatingTask, setCreatingTask] = useState(false);

  const handleCreateTask = async () => {
    if (!newTask.titulo.trim()) return;
    if (createTaskLockRef.current) return;
    createTaskLockRef.current = true;
    setCreatingTask(true);
    try {
      const res = await tasksService.criar({
        projetoId: projectId,
        titulo: newTask.titulo.trim(),
        descricao: newTask.descricao.trim() || undefined,
        status: newTaskStatus,
        prioridade: newTask.prioridade,
        prazo: newTask.prazo || undefined,
        responsavelId: newTask.responsavelId || undefined,
        tags: newTask.tags ? newTask.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      });
      const created = res.data.data;
      const task: Task = {
        id: created.id,
        numero: nextNumero,
        titulo: created.titulo,
        descricao: created.descricao ?? undefined,
        status: (created.status as TaskStatus) ?? 'NAO_INICIADA',
        prioridade: (created.prioridade as TaskPriority) ?? 'MEDIA',
        prazo: created.prazo ? created.prazo.split('T')[0] : undefined,
        responsavel: created.responsavelId ? responsaveis.find(r => r.id === created.responsavelId) : undefined,
        criadoPorId: currentUserId,
        tags: created.tags ?? [],
        createdAt: created.criadoEm.split('T')[0],
        notas: [], arquivos: [], membros: [],
      };
      const updated = [task, ...tasks];
      setTasks(updated);
      setNextNumero(nextNumero + 1);
      savePersistedTasksRaw(projectId, updated);
      setNewTask({ titulo: '', descricao: '', prioridade: 'MEDIA', prazo: '', responsavelId: '', tags: '' });
      setNewTaskStatus('NAO_INICIADA');
      setShowNewTaskModal(false);
      toast.success('Tarefa criada.');
    } catch {
      toast.error('Erro ao criar tarefa.');
    } finally {
      createTaskLockRef.current = false;
      setCreatingTask(false);
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    // Optimistic update
    const prev = tasks;
    const updated = tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t);
    setTasks(updated);
    if (selectedTask?.id === taskId) setSelectedTask({ ...selectedTask, status: newStatus });
    savePersistedTasksRaw(projectId, updated);
    try {
      await tasksService.atualizarStatus(taskId, newStatus);
    } catch {
      setTasks(prev);
      savePersistedTasksRaw(projectId, prev);
      toast.error('Erro ao atualizar status.');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta tarefa?')) return;
    try {
      await tasksService.deletar(taskId);
      const updated = tasks.filter(t => t.id !== taskId);
      setTasks(updated);
      setOpenMenuId(null);
      if (selectedTask?.id === taskId) setSelectedTask(null);
      savePersistedTasksRaw(projectId, updated);
      toast.success('Tarefa excluída.');
    } catch {
      toast.error('Erro ao excluir tarefa.');
    }
  };

  const openTaskDetail = (task: Task) => {
    setSelectedTask(task);
    setDetailTab('detalhes');
    setEditMode(false);
    setEditForm({
      titulo: task.titulo,
      descricao: task.descricao || '',
      status: task.status,
      prioridade: task.prioridade,
      prazo: task.prazo || '',
      responsavelId: task.responsavel?.id || '',
      tags: task.tags?.join(', ') || '',
    });
    setOpenMenuId(null);
  };

  const handleSaveEdit = async () => {
    if (!selectedTask || !editForm.titulo.trim()) return;
    const updatedTask: Task = {
      ...selectedTask,
      titulo: editForm.titulo.trim(),
      descricao: editForm.descricao.trim() || undefined,
      status: editForm.status,
      prioridade: editForm.prioridade,
      prazo: editForm.prazo || undefined,
      responsavel: editForm.responsavelId ? responsaveis.find(r => r.id === editForm.responsavelId) : undefined,
      tags: editForm.tags ? editForm.tags.split(',').map((tag) => tag.trim()).filter(Boolean) : undefined,
    };
    try {
      await tasksService.atualizar(selectedTask.id, {
        titulo: updatedTask.titulo,
        descricao: updatedTask.descricao,
        status: updatedTask.status,
        prioridade: updatedTask.prioridade,
        prazo: updatedTask.prazo,
        responsavelId: updatedTask.responsavel?.id || null,
        tags: updatedTask.tags ?? [],
      });
      const updated = tasks.map(t => t.id === selectedTask.id ? updatedTask : t);
      setTasks(updated);
      setSelectedTask(updatedTask);
      setEditMode(false);
      savePersistedTasksRaw(projectId, updated);
      toast.success('Tarefa atualizada.');
    } catch {
      toast.error('Erro ao salvar tarefa.');
    }
  };

  const handleAddNote = () => {
    if (!selectedTask || !newNote.trim() || !newNoteRelevancia) return;
    
    const note: TaskNote = {
      id: `note-${Date.now()}`,
      content: newNote.trim(),
      author: 'Você',
      createdAt: new Date().toISOString().split('T')[0],
      relevancia: newNoteRelevancia as Relevancia,
    };
    
    const updatedTask = {
      ...selectedTask,
      notas: [...(selectedTask.notas || []), note],
    };
    
    setTasks(tasks.map(t => t.id === selectedTask.id ? updatedTask : t));
    setSelectedTask(updatedTask);
    setNewNote('');
    setNewNoteRelevancia('');
  };

  const refreshTaskAttachments = useCallback(
    async (taskId: string) => {
      const files = await filesService.listar(projectId, { taskId });
      setTaskAttachments(files);
      const mapped = files.map(japFileToTaskFile);
      setSelectedTask((p) => (p && p.id === taskId ? { ...p, arquivos: mapped } : p));
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, arquivos: mapped } : t)));
    },
    [projectId]
  );

  const handleTaskAttachmentFiles = async (list: FileList | null) => {
    if (!list?.length || !selectedTask) return;
    if (uploadAttachmentsLockRef.current) return;
    uploadAttachmentsLockRef.current = true;
    setTaskAttachmentsUploading(true);
    const taskId = selectedTask.id;
    try {
      for (const file of Array.from(list)) {
        await filesService.uploadAnexoTarefa(projectId, taskId, file);
      }
      toast.success(list.length > 1 ? 'Arquivos enviados.' : 'Arquivo enviado.');
      await refreshTaskAttachments(taskId);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(
        typeof msg === 'string' && msg.trim()
          ? msg
          : 'Erro ao enviar arquivo(s). Em produção é necessário Supabase (URL + service role) e bucket "files" no projeto.'
      );
    } finally {
      uploadAttachmentsLockRef.current = false;
      setTaskAttachmentsUploading(false);
      if (taskAttachmentInputRef.current) taskAttachmentInputRef.current.value = '';
    }
  };

  const handleDeleteTaskAttachment = async (f: JapFileItem) => {
    if (!selectedTask) return;
    if (!confirm(`Remover "${f.nome}"?`)) return;
    try {
      await filesService.excluir(projectId, f.id);
      toast.success('Arquivo removido.');
      setAttachmentPreview((p) => (p?.file.id === f.id ? null : p));
      await refreshTaskAttachments(selectedTask.id);
    } catch {
      toast.error('Erro ao remover arquivo.');
    }
  };

  const handlePreviewTaskAttachment = async (f: JapFileItem) => {
    try {
      const url = await filesService.obterUrlAssinada(projectId, f.id);
      setAttachmentPreview({ file: f, url });
    } catch {
      toast.error('Não foi possível carregar a pré-visualização.');
    }
  };

  const handleDownloadTaskAttachment = async (f: JapFileItem) => {
    try {
      const url = await filesService.obterUrlAssinada(projectId, f.id);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      toast.error('Erro ao baixar.');
    }
  };

  const handleConfirmAddCollaborator = async () => {
    if (!selectedTask || pendingAddMemberIds.length === 0 || savingCollaborator) return;
    const ids = [...new Set(pendingAddMemberIds)];
    const membrosAntes = selectedTask.membros?.length ?? 0;
    setSavingCollaborator(true);
    try {
      let nextTask: Task = selectedTask;
      for (const memberId of ids) {
        const member = responsaveis.find((r) => r.id === memberId);
        if (!member) continue;
        if (nextTask.membros?.some((m) => m.id === memberId)) continue;
        if (nextTask.responsavel?.id === memberId) {
          toast.error('O responsável já está na tarefa; colaboradores são outras pessoas.');
          continue;
        }
        const row = await tasksService.adicionarColaborador(nextTask.id, memberId);
        const newMember: TaskMember = {
          id: row.userId,
          name: row.user?.name ?? member.name,
          role: 'Colaborador',
          picture: row.user?.picture ?? undefined,
        };
        nextTask = {
          ...nextTask,
          membros: [...(nextTask.membros || []), newMember],
        };
      }
      setTasks((prev) => {
        const next = prev.map((t) => (t.id === nextTask.id ? nextTask : t));
        savePersistedTasksRaw(projectId, next);
        return next;
      });
      setSelectedTask(nextTask);
      setPendingAddMemberIds([]);
      setShowAddMember(false);
      const addedCount = (nextTask.membros?.length ?? 0) - membrosAntes;
      if (addedCount === 1) toast.success('Colaborador adicionado');
      else if (addedCount > 1) toast.success(`${addedCount} colaboradores adicionados`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Não foi possível adicionar o colaborador.';
      toast.error(msg);
    } finally {
      setSavingCollaborator(false);
    }
  };

  /** Rodapé das abas não-detalhes: em Pessoas com seleção pendente, Salvar persiste os colaboradores. */
  const handleFooterSalvarNaoDetalhes = async () => {
    if (detailTab === 'pessoas' && pendingAddMemberIds.length > 0) {
      await handleConfirmAddCollaborator();
      return;
    }
    setSelectedTask(null);
  };

  const handleFooterCancelarNaoDetalhes = () => {
    setPendingAddMemberIds([]);
    setShowAddMember(false);
    setSelectedTask(null);
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!selectedTask) return;

    try {
      await tasksService.removerColaborador(selectedTask.id, memberId);
      const updatedTask = {
        ...selectedTask,
        membros: selectedTask.membros?.filter((m) => m.id !== memberId) || [],
      };
      setTasks((prev) => {
        const next = prev.map((t) => (t.id === selectedTask.id ? updatedTask : t));
        savePersistedTasksRaw(projectId, next);
        return next;
      });
      setSelectedTask(updatedTask);
      toast.success('Colaborador removido');
    } catch {
      toast.error('Não foi possível remover o colaborador.');
    }
  };

  const renderStatsInline = () => (
    <div className={`flex flex-wrap items-center ${DesignTokens.spacing.gapSmall} ${DesignTokens.typography.bodySmall}`}>
      <div className="flex items-center gap-1.5">
        <span className={`${DesignTokens.typography.body} font-bold`}>{stats.total}</span>
        <span className={DesignTokens.typography.bodySecondary}>tarefas</span>
      </div>
      <span className="text-zinc-400">•</span>
      <div className="flex items-center gap-1.5">
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">{stats.concluidas}</span>
        <span className="text-emerald-700 font-medium">{stats.total > 0 ? Math.round((stats.concluidas / stats.total) * 100) : 0}% concluídas</span>
      </div>
      <span className="text-zinc-400">•</span>
      <div className="flex items-center gap-1.5">
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">{stats.emAndamento}</span>
        <span className="text-blue-700 font-medium">em andamento</span>
      </div>
      {stats.bloqueadas > 0 && (
        <>
          <span className="text-zinc-400">•</span>
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-100 text-red-700 text-xs font-bold">{stats.bloqueadas}</span>
            <span className="text-red-700 font-medium">bloqueadas</span>
          </div>
        </>
      )}
      {stats.atrasadas > 0 && (
        <>
          <span className="text-zinc-400">•</span>
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">{stats.atrasadas}</span>
            <span className="text-amber-700 font-medium">atrasadas</span>
          </div>
        </>
      )}
    </div>
  );

  const screenActionBarPill = DesignTokens.projectTab.pill;

  const renderTarefasScreenActions = () => (
    <div className="w-full space-y-3 pb-4" role="toolbar" aria-label="Ações e filtros de tarefas">
      {/* Linha 1: Filtros principais - scroll horizontal se necessário */}
      <div className="overflow-x-auto -mx-1 px-1 pb-1" style={{ scrollbarWidth: 'thin', scrollbarColor: '#d4d4d8 transparent' }}>
        <div className="flex items-center gap-2 min-w-max">
          <button
            type="button"
            onClick={() => {
              setNewTaskStatus('NAO_INICIADA');
              setShowNewTaskModal(true);
            }}
            className={clsx(
              screenActionBarPill,
              DesignTokens.bg.dark,
              DesignTokens.text.white,
              'shadow-md hover:opacity-95 flex-shrink-0'
            )}
          >
            <Plus className="h-4 w-4 flex-shrink-0" />
            <span>Nova tarefa</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveFilterTab('todas');
              setView('lista');
            }}
            className={clsx(
              screenActionBarPill,
              'flex-shrink-0',
              activeFilterTab === 'todas'
                ? DesignTokens.projectTab.pillActive
                : DesignTokens.projectTab.pillInactive
            )}
          >
            <Layers
              className={clsx(
                'h-4 w-4 flex-shrink-0',
                activeFilterTab === 'todas' ? DesignTokens.text.white : DesignTokens.text.secondary
              )}
            />
            <span className="truncate">Todas as tarefas</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveFilterTab('minhas');
              setView('lista');
            }}
            className={clsx(
              screenActionBarPill,
              'flex-shrink-0',
              activeFilterTab === 'minhas'
                ? DesignTokens.projectTab.pillActive
                : DesignTokens.projectTab.pillInactive
            )}
          >
            <CheckSquare
              className={clsx(
                'h-4 w-4 flex-shrink-0',
                activeFilterTab === 'minhas' ? DesignTokens.text.white : DesignTokens.text.secondary
              )}
            />
            <span className="truncate">Minhas tarefas</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveFilterTab('criadas');
              setView('lista');
            }}
            className={clsx(
              screenActionBarPill,
              'flex-shrink-0',
              activeFilterTab === 'criadas'
                ? DesignTokens.projectTab.pillActive
                : DesignTokens.projectTab.pillInactive
            )}
          >
            <User
              className={clsx(
                'h-4 w-4 flex-shrink-0',
                activeFilterTab === 'criadas' ? DesignTokens.text.white : DesignTokens.text.secondary
              )}
            />
            <span className="truncate">Criadas por mim</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveFilterTab('vencidas');
              setView('lista');
            }}
            className={clsx(
              screenActionBarPill,
              'flex-shrink-0',
              activeFilterTab === 'vencidas'
                ? DesignTokens.projectTab.pillActive
                : DesignTokens.projectTab.pillInactive
            )}
          >
            <AlertCircle
              className={clsx(
                'h-4 w-4 flex-shrink-0',
                activeFilterTab === 'vencidas' ? DesignTokens.text.white : DesignTokens.text.secondary
              )}
            />
            <span className="truncate">Prazos vencidos</span>
            {filterCounts.vencidas > 0 && (
              <span
                className={clsx(
                  'min-w-[18px] h-4 px-1 rounded-full flex items-center justify-center text-xs font-semibold',
                  activeFilterTab === 'vencidas' ? 'bg-white/20 text-white' : 'bg-red-500 text-white'
                )}
              >
                {filterCounts.vencidas}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveFilterTab('delegadas-para');
              setView('lista');
            }}
            className={clsx(
              screenActionBarPill,
              'flex-shrink-0',
              activeFilterTab === 'delegadas-para'
                ? DesignTokens.projectTab.pillActive
                : DesignTokens.projectTab.pillInactive
            )}
          >
            <Send
              className={clsx(
                'h-4 w-4 flex-shrink-0',
                activeFilterTab === 'delegadas-para' ? DesignTokens.text.white : DesignTokens.text.secondary
              )}
            />
            <span className="truncate">Delegadas para mim</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveFilterTab('delegadas-por');
              setView('lista');
            }}
            className={clsx(
              screenActionBarPill,
              'flex-shrink-0',
              activeFilterTab === 'delegadas-por'
                ? DesignTokens.projectTab.pillActive
                : DesignTokens.projectTab.pillInactive
            )}
          >
            <List
              className={clsx(
                'h-4 w-4 flex-shrink-0',
                activeFilterTab === 'delegadas-por' ? DesignTokens.text.white : DesignTokens.text.secondary
              )}
            />
            <span className="truncate">Delegadas por mim</span>
          </button>
        </div>
      </div>

      {/* Linha 2: Busca + Controles - sempre organizada */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        {/* Busca */}
        <div className="relative flex-1 min-w-0 sm:min-w-[200px] sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar tarefa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={clsx(DesignTokens.form.controlSm, 'h-10 pl-10 pr-4 text-sm')}
            aria-label="Buscar tarefa"
          />
        </div>

        {/* Controles - sempre organizados, sem sobreposição */}
        <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
          {/* Filtrar */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowFilterDropdown(!showFilterDropdown)}
              className={clsx(
                DesignTokens.projectTab.pill,
                hasActiveFilters
                  ? DesignTokens.projectTab.pillActive
                  : DesignTokens.projectTab.pillInactive
              )}
            >
              <Filter className="h-4 w-4" />
              Filtrar
              {hasActiveFilters && (
                <span className="ml-1 px-1.5 py-0.5 bg-white text-zinc-900 rounded-full text-xs font-medium">
                  {[filterStatus !== 'TODOS', filterPriority !== 'TODOS', filterResponsavel !== 'TODOS', filterData !== 'TODAS'].filter(Boolean).length}
                </span>
              )}
              <ChevronDown className="h-4 w-4" />
            </button>

            {showFilterDropdown && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setShowFilterDropdown(false)} />
                <div className="absolute right-0 top-full mt-2 w-72 bg-white border-0 rounded-xl shadow-xl z-40 p-4">
                  <div className="space-y-4">
                    <div>
                      <label className={STYLES.label}>Status</label>
                      <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value as TaskStatus | 'TODOS')}
                        className={clsx(STYLES.input, 'mt-1')}
                      >
                        <option value="TODOS">Todos</option>
                        {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                          <option key={key} value={key}>{config.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={STYLES.label}>Prioridade</label>
                      <select
                        value={filterPriority}
                        onChange={(e) => setFilterPriority(e.target.value as TaskPriority | 'TODOS')}
                        className={clsx(STYLES.input, 'mt-1')}
                      >
                        <option value="TODOS">Todas</option>
                        {Object.entries(PRIORITY_CONFIG).map(([key, config]) => (
                          <option key={key} value={key}>{config.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={STYLES.label}>Responsável</label>
                      <select
                        value={filterResponsavel}
                        onChange={(e) => setFilterResponsavel(e.target.value)}
                        className={clsx(STYLES.input, 'mt-1')}
                      >
                        <option value="TODOS">Todos</option>
                        {responsaveis.map((r) => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={STYLES.label}>Data (Prazo)</label>
                      <select
                        value={filterData}
                        onChange={(e) => {
                          setFilterData(e.target.value);
                          if (e.target.value !== 'RANGE') {
                            setFilterDataInicio('');
                            setFilterDataFim('');
                          }
                        }}
                        className={clsx(STYLES.input, 'mt-1')}
                      >
                        <option value="TODAS">Todas</option>
                        <option value="HOJE">Hoje</option>
                        <option value="ESTA_SEMANA">Esta semana</option>
                        <option value="ESTE_MES">Este mês</option>
                        <option value="VENCIDAS">Vencidas</option>
                        <option value="FUTURAS">Futuras</option>
                        <option value="RANGE">Período específico</option>
                      </select>
                    </div>
                    {filterData === 'RANGE' && (
                      <div className="space-y-3 pt-3 mt-2 bg-zinc-50/50 -mx-1 px-1 rounded-lg">
                        <div>
                          <label className={STYLES.label}>Data inicial</label>
                          <input
                            type="date"
                            value={filterDataInicio}
                            onChange={(e) => setFilterDataInicio(e.target.value)}
                            className={clsx(STYLES.input, 'mt-1')}
                          />
                        </div>
                        <div>
                          <label className={STYLES.label}>Data final</label>
                          <input
                            type="date"
                            value={filterDataFim}
                            onChange={(e) => setFilterDataFim(e.target.value)}
                            className={clsx(STYLES.input, 'mt-1')}
                          />
                        </div>
                      </div>
                    )}
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="w-full py-2 text-sm text-zinc-600 hover:text-zinc-900 transition-colors pt-3 mt-1"
                      >
                        Limpar filtros
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Visualização List/Grid */}
          <div className={DesignTokens.projectTab.viewSegment}>
            <button
              type="button"
              onClick={() => setView('lista')}
              className={clsx(
                DesignTokens.projectTab.viewSegmentBtn,
                view === 'lista' ? DesignTokens.projectTab.viewSegmentBtnActive : DesignTokens.projectTab.viewSegmentBtnIdle
              )}
              title="Lista"
              aria-label="Visualização em lista"
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView('board')}
              className={clsx(
                DesignTokens.projectTab.viewSegmentBtn,
                view === 'board' ? DesignTokens.projectTab.viewSegmentBtnActive : DesignTokens.projectTab.viewSegmentBtnIdle
              )}
              title="Board"
              aria-label="Visualização em board"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>

          {/* Expandir */}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className={DesignTokens.projectTab.iconBtn}
            title={isExpanded ? 'Minimizar' : 'Expandir'}
          >
            {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          {/* Histórico */}
          {onShowHistory && (
            <button
              type="button"
              onClick={onShowHistory}
                className={DesignTokens.projectTab.iconBtn}
              title="Ver histórico de alterações"
            >
              <History className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const renderControls = () => (
    <div className="pt-3 pb-4">
      <div className="flex items-center justify-between">
        {renderStatsInline()}
      </div>
    </div>
  );

  const renderTaskRow = (task: Task) => {
    const config = STATUS_CONFIG[task.status];
    const StatusIcon = config.icon;
    const isOverdue = task.prazo && (parseDateSafe(task.prazo) ?? new Date()) < new Date() && task.status !== 'CONCLUIDA';

    return (
      <tr 
        key={task.id} 
        className="border-b border-zinc-100 hover:bg-zinc-50 transition-all duration-200 cursor-pointer group"
        onClick={() => openTaskDetail(task)}
      >
        <td className="py-3.5 px-4">
          <span className="text-xs font-mono text-zinc-600 font-medium">#{task.numero}</span>
        </td>
        <td className="py-3.5 px-4">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-zinc-900 truncate">{task.titulo}</p>
              {task.tags && task.tags.length > 0 && (
                <div className="flex items-center gap-1.5 mt-1.5">
                  {task.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="px-2 py-0.5 bg-zinc-100 text-zinc-700 rounded-md text-xs font-medium">{tag}</span>
                  ))}
                  {task.tags.length > 3 && (
                    <span className="text-xs text-zinc-600 font-medium">+{task.tags.length - 3}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </td>
        <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
          <div className="relative group/status">
            <button className={clsx('inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200', config.bg, config.color)}>
              <StatusIcon className="h-3.5 w-3.5" />
              {config.label}
            </button>
            <div className="absolute left-0 top-full mt-1 w-44 bg-white border border-zinc-200 rounded-xl shadow-xl z-20 py-1.5 opacity-0 invisible group-hover/status:opacity-100 group-hover/status:visible transition-all duration-200">
              {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
                const Icon = cfg.icon;
                return (
                  <button
                    key={key}
                    onClick={() => handleStatusChange(task.id, key as TaskStatus)}
                    className={clsx(
                      'w-full flex items-center gap-2 px-3 py-2 text-sm font-medium hover:bg-zinc-50 transition-colors',
                      task.status === key ? 'bg-zinc-100' : ''
                    )}
                  >
                    <Icon className={clsx('h-4 w-4', cfg.color)} />
                    <span className="text-zinc-700">{cfg.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </td>
        <td className="py-3.5 px-4">
          <Badge variant={PRIORITY_CONFIG[task.prioridade].variant}>{PRIORITY_CONFIG[task.prioridade].label}</Badge>
        </td>
        <td className="py-3.5 px-4">
          {task.responsavel ? (
            <div className="flex items-center gap-2">
              <Avatar src={(task.responsavel as { picture?: string | null }).picture} initials={task.responsavel.name.slice(0, 2).toUpperCase()} alt={task.responsavel.name} size="sm" />
              <span className="text-sm text-zinc-700 font-medium">{task.responsavel.name}</span>
            </div>
          ) : (
            <span className="text-sm text-zinc-400">—</span>
          )}
        </td>
        <td className="py-3.5 px-4">
          {task.prazo ? (
            <span className={clsx('text-sm font-medium', isOverdue ? 'text-red-600' : 'text-zinc-700')}>
              {formatDateBR(task.prazo)}
            </span>
          ) : (
            <span className="text-sm text-zinc-400">—</span>
          )}
        </td>
        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
          <div className="relative inline-block">
            <button 
              onClick={() => setOpenMenuId(openMenuId === task.id ? null : task.id)}
              className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-600 transition-colors"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {openMenuId === task.id && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />
                <div className="absolute right-0 top-full mt-1 w-40 bg-white border border-zinc-200 rounded-xl shadow-lg z-20 py-1">
                  <button
                    onClick={() => openTaskDetail(task)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
                  >
                    <Eye className="h-4 w-4" />
                    Abrir
                  </button>
                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Excluir
                  </button>
                </div>
              </>
            )}
          </div>
        </td>
      </tr>
    );
  };

  const renderKanbanCard = (task: Task) => {
    const priorityConfig = PRIORITY_CONFIG[task.prioridade];
    const isOverdue = task.prazo && (parseDateSafe(task.prazo) ?? new Date()) < new Date() && task.status !== 'CONCLUIDA';

    return (
      <div
        key={task.id}
        onClick={() => openTaskDetail(task)}
        className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xl hover:shadow-2xl hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group"
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <span className="text-xs font-mono text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded-lg font-medium">#{task.numero}</span>
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button 
              onClick={() => setOpenMenuId(openMenuId === task.id ? null : task.id)}
              className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500 opacity-0 group-hover:opacity-100 transition-all duration-200"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {openMenuId === task.id && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />
                <div className="absolute right-0 top-full mt-1 w-36 bg-white border border-zinc-200 rounded-xl shadow-xl z-20 py-1">
                  <button
                    onClick={() => openTaskDetail(task)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                  >
                    <Eye className="h-4 w-4" />
                    Abrir
                  </button>
                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                    Excluir
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
        <p className="text-sm font-semibold text-zinc-900 mb-3 line-clamp-2 leading-snug">{task.titulo}</p>
        <div className="flex items-center justify-between mb-3">
          <Badge variant={priorityConfig.variant} className="text-xs">{priorityConfig.label}</Badge>
          {task.responsavel && (
            <Avatar src={(task.responsavel as { picture?: string | null }).picture} initials={task.responsavel.name.slice(0, 2).toUpperCase()} size="sm" />
          )}
        </div>
        {task.prazo && (
          <div className={clsx('flex items-center gap-1.5 text-xs font-medium', isOverdue ? 'text-red-600' : 'text-zinc-600')}>
            <Calendar className="h-3.5 w-3.5" />
            {formatDateBR(task.prazo)}
          </div>
        )}
        {task.tags && task.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {task.tags.slice(0, 2).map((tag) => (
              <span key={tag} className="px-2 py-0.5 bg-zinc-100 text-zinc-700 rounded-md text-xs font-medium">{tag}</span>
            ))}
          </div>
        )}
        {((task.notas?.length || 0) > 0 || (task.arquivos?.length || 0) > 0 || (task.membros?.length || 0) > 1) && (
          <div className="flex items-center gap-3 mt-3 pt-3 border-t border-zinc-100 text-zinc-600">
            {(task.notas?.length || 0) > 0 && (
              <div className="flex items-center gap-1 text-xs font-medium">
                <MessageSquare className="h-3.5 w-3.5" />
                {task.notas?.length}
              </div>
            )}
            {(task.arquivos?.length || 0) > 0 && (
              <div className="flex items-center gap-1 text-xs font-medium">
                <Paperclip className="h-3.5 w-3.5" />
                {task.arquivos?.length}
              </div>
            )}
            {(task.membros?.length || 0) > 1 && (
              <div className="flex items-center gap-1 text-xs font-medium">
                <Users className="h-3.5 w-3.5" />
                {task.membros?.length}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderTaskDetailPanel = () => {
    if (!selectedTask) return null;

    const config = STATUS_CONFIG[selectedTask.status];
    const StatusIcon = config.icon;

    return createPortal(
      <>
      <div 
        className="fixed bg-black/40 overflow-y-auto"
        style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, width: '100vw', height: '100vh', zIndex: isExpanded ? 999999 : 9999, margin: 0 }}
      >
        <div className="min-h-full flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto overflow-x-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-zinc-200 bg-gradient-to-r from-zinc-50 to-white">
            <div className="flex items-center gap-3">
              <span className="px-2 py-1 bg-zinc-100 text-zinc-500 rounded-lg text-xs font-mono">#{selectedTask.numero}</span>
              <div className={clsx('flex items-center gap-1.5 px-3 py-1.5 rounded-lg', config.bg)}>
                <StatusIcon className={clsx('h-4 w-4', config.color)} />
                <span className={clsx('text-sm font-medium', config.color)}>{config.label}</span>
              </div>
            </div>
            <button
              onClick={() => setSelectedTask(null)}
              className="p-2 rounded-lg hover:bg-zinc-100 transition-colors"
            >
              <X className="h-5 w-5 text-zinc-500" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-zinc-200 bg-white px-6">
            {[
              { id: 'detalhes', label: 'Detalhes', icon: FileText },
              { id: 'notas', label: 'Notas', icon: MessageSquare, count: selectedTask.notas?.length },
              { id: 'arquivos', label: 'Arquivos', icon: Paperclip, count: selectedTask.arquivos?.length },
              { id: 'pessoas', label: 'Pessoas', icon: Users, count: selectedTask.membros?.length },
            ].map((tab) => {
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setDetailTab(tab.id as DetailTab)}
                  className={clsx(
                    'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
                    detailTab === tab.id 
                      ? 'border-zinc-900 text-zinc-900' 
                      : 'border-transparent text-zinc-500 hover:text-zinc-700'
                  )}
                >
                  <TabIcon className="h-4 w-4" />
                  {tab.label}
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className="px-1.5 py-0.5 bg-zinc-100 text-zinc-600 rounded-full text-xs">{tab.count}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {detailTab === 'detalhes' && (
              <div className="space-y-6">
                {editMode ? (
                  <>
                    <div>
                      <label className={STYLES.label}>Título *</label>
                      <input
                        type="text"
                        value={editForm.titulo}
                        onChange={(e) => setEditForm({ ...editForm, titulo: e.target.value })}
                        className={clsx(STYLES.input, 'mt-1')}
                      />
                    </div>
                    <div>
                      <label className={STYLES.label}>Descrição</label>
                      <textarea
                        value={editForm.descricao}
                        onChange={(e) => setEditForm({ ...editForm, descricao: e.target.value })}
                        className={clsx(STYLES.input, 'mt-1 resize-none')}
                        rows={4}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={STYLES.label}>Status</label>
                        <select
                          value={editForm.status}
                          onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TaskStatus })}
                          className={clsx(STYLES.input, 'mt-1')}
                        >
                          {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                            <option key={key} value={key}>{cfg.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={STYLES.label}>Prioridade</label>
                        <select
                          value={editForm.prioridade}
                          onChange={(e) => setEditForm({ ...editForm, prioridade: e.target.value as TaskPriority })}
                          className={clsx(STYLES.input, 'mt-1')}
                        >
                          {Object.entries(PRIORITY_CONFIG).map(([key, cfg]) => (
                            <option key={key} value={key}>{cfg.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={STYLES.label}>Responsável</label>
                        <select
                          value={editForm.responsavelId}
                          onChange={(e) => setEditForm({ ...editForm, responsavelId: e.target.value })}
                          className={clsx(STYLES.input, 'mt-1')}
                        >
                          <option value="">Selecione...</option>
                          {responsaveis.map((r) => (
                            <option key={r.id} value={r.id}>{r.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={STYLES.label}>Prazo</label>
                        <input
                          type="date"
                          value={editForm.prazo}
                          onChange={(e) => setEditForm({ ...editForm, prazo: e.target.value })}
                          className={clsx(STYLES.input, 'mt-1')}
                        />
                      </div>
                    </div>
                    <div>
                      <label className={STYLES.label}>Tags (separadas por vírgula)</label>
                      <input
                        type="text"
                        value={editForm.tags}
                        onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })}
                        className={clsx(STYLES.input, 'mt-1')}
                        placeholder="Ex: frontend, urgente, bug"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <h2 className="text-xl font-semibold text-zinc-900 mb-2">{selectedTask.titulo}</h2>
                      {selectedTask.descricao ? (
                        <p className="text-zinc-600 leading-relaxed">{selectedTask.descricao}</p>
                      ) : (
                        <p className="text-zinc-400 italic">Sem descrição</p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <div className={clsx('p-2 rounded-lg', config.bg)}>
                            <StatusIcon className={clsx('h-5 w-5', config.color)} />
                          </div>
                          <div>
                            <p className={STYLES.label}>Status</p>
                            <p className="font-medium text-zinc-900">{config.label}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-zinc-100">
                            <Flag className={clsx('h-5 w-5', PRIORITY_CONFIG[selectedTask.prioridade].color)} />
                          </div>
                          <div>
                            <p className={STYLES.label}>Prioridade</p>
                            <p className="font-medium text-zinc-900">{PRIORITY_CONFIG[selectedTask.prioridade].label}</p>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-zinc-100">
                            <Calendar className="h-5 w-5 text-zinc-500" />
                          </div>
                          <div>
                            <p className={STYLES.label}>Prazo</p>
                            <p className="font-medium text-zinc-900">
                              {formatDateBR(selectedTask.prazo)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {selectedTask.responsavel ? (
                            <>
                              <Avatar src={(selectedTask.responsavel as { picture?: string | null }).picture} initials={selectedTask.responsavel.name.slice(0, 2).toUpperCase()} alt={selectedTask.responsavel.name} size="md" />
                              <div>
                                <p className={STYLES.label}>Responsável</p>
                                <p className="font-medium text-zinc-900">{selectedTask.responsavel.name}</p>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="p-2 rounded-lg bg-zinc-100">
                                <Users className="h-5 w-5 text-zinc-400" />
                              </div>
                              <div>
                                <p className={STYLES.label}>Responsável</p>
                                <p className="text-zinc-400">Não atribuído</p>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {selectedTask.tags && selectedTask.tags.length > 0 && (
                      <div>
                        <p className={clsx(STYLES.label, 'mb-2')}>Tags</p>
                        <div className="flex flex-wrap gap-2">
                          {selectedTask.tags.map((tag) => (
                            <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-100 text-zinc-700 rounded-lg text-sm">
                              <Tag className="h-3 w-3" />
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-4 border-t border-zinc-200">
                      <p className={STYLES.small}>Criada em {new Date(selectedTask.createdAt).toLocaleDateString('pt-BR')}</p>
                    </div>
                  </>
                )}
              </div>
            )}

            {detailTab === 'notas' && (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Avatar src={user?.picture} initials="V" alt="Você" size="sm" />
                  <div className="flex-1 space-y-3">
                    <textarea
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Adicionar uma nota..."
                      className={clsx(STYLES.input, 'resize-none')}
                      rows={3}
                    />
                    <div>
                      <label className={STYLES.label}>Relevância *</label>
                      <select
                        value={newNoteRelevancia}
                        onChange={(e) => setNewNoteRelevancia(e.target.value as Relevancia | '')}
                        className={clsx(STYLES.input, 'mt-1')}
                        required
                      >
                        <option value="">Selecione...</option>
                        <option value="ALTA">Alta</option>
                        <option value="MEDIA">Média</option>
                        <option value="BAIXA">Baixa</option>
                      </select>
                    </div>
                    <div className="flex justify-end">
                      <button
                        onClick={handleAddNote}
                        disabled={!newNote.trim() || !newNoteRelevancia}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Send className="h-4 w-4" />
                        Enviar
                      </button>
                    </div>
                  </div>
                </div>

                {selectedTask.notas && selectedTask.notas.length > 0 ? (
                  <div className="space-y-4 pt-4 border-t border-zinc-200">
                    {selectedTask.notas.map((note) => {
                      const getRelevanciaColor = (relevancia: Relevancia) => {
                        switch (relevancia) {
                          case 'ALTA':
                            return 'bg-red-50 border-red-200';
                          case 'MEDIA':
                            return 'bg-yellow-50 border-yellow-200';
                          case 'BAIXA':
                            return 'bg-green-50 border-green-200';
                          default:
                            return 'bg-zinc-50 border-zinc-200';
                        }
                      };

                      const getRelevanciaLabel = (relevancia: Relevancia) => {
                        switch (relevancia) {
                          case 'ALTA':
                            return { text: 'Alta', color: 'bg-red-100 text-red-700 border-red-300' };
                          case 'MEDIA':
                            return { text: 'Média', color: 'bg-yellow-100 text-yellow-700 border-yellow-300' };
                          case 'BAIXA':
                            return { text: 'Baixa', color: 'bg-green-100 text-green-700 border-green-300' };
                          default:
                            return { text: '', color: '' };
                        }
                      };

                      const relevanciaLabel = getRelevanciaLabel(note.relevancia);
                      
                      return (
                        <div key={note.id} className="flex items-start gap-3">
                          <Avatar src={(note as { picture?: string | null }).picture} initials={note.author.slice(0, 2).toUpperCase()} alt={note.author} size="sm" />
                          <div className={clsx('flex-1 rounded-xl p-4 border-2', getRelevanciaColor(note.relevancia))}>
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-zinc-900 text-sm">{note.author}</span>
                                {relevanciaLabel.text && (
                                  <span className={clsx('px-2 py-0.5 rounded-full text-xs font-semibold border', relevanciaLabel.color)}>
                                    Relevância: {relevanciaLabel.text}
                                  </span>
                                )}
                              </div>
                              <span className={STYLES.small}>{new Date(note.createdAt).toLocaleDateString('pt-BR')}</span>
                            </div>
                            <p className="text-zinc-700 text-sm">{note.content}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-zinc-400">
                    <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>Nenhuma nota ainda</p>
                  </div>
                )}
              </div>
            )}

            {detailTab === 'arquivos' && (
              <div className="space-y-4">
                <input
                  ref={taskAttachmentInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => handleTaskAttachmentFiles(e.target.files)}
                />
                <div
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (!taskAttachmentsUploading) taskAttachmentInputRef.current?.click();
                    }
                  }}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setArquivosDragActive(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setArquivosDragActive(false);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setArquivosDragActive(false);
                    if (!taskAttachmentsUploading) handleTaskAttachmentFiles(e.dataTransfer.files);
                  }}
                  onClick={() => {
                    if (!taskAttachmentsUploading) taskAttachmentInputRef.current?.click();
                  }}
                  className={clsx(
                    'p-6 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors',
                    arquivosDragActive
                      ? 'border-zinc-500 bg-zinc-200 border-solid'
                      : 'border-zinc-300 bg-zinc-50/80 hover:border-zinc-400 hover:bg-zinc-100',
                    taskAttachmentsUploading && 'opacity-60 pointer-events-none'
                  )}
                >
                  <Upload className={clsx('h-8 w-8 mx-auto mb-2', DesignTokens.text.muted)} />
                  <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>
                    {taskAttachmentsUploading ? 'Enviando…' : 'Arraste arquivos aqui ou clique para selecionar'}
                  </p>
                  <p className={clsx(STYLES.small, 'mt-1')}>PDF, imagens, Office e vídeos (até 50 MB por arquivo)</p>
                </div>

                {taskAttachmentsLoading ? (
                  <div className="flex justify-center py-10">
                    <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
                  </div>
                ) : taskAttachments.length > 0 ? (
                  <div className="space-y-2">
                    {taskAttachments.map((file) => (
                      <div
                        key={file.id}
                        className="flex flex-wrap items-center justify-between gap-2 p-3 bg-zinc-50 rounded-xl hover:bg-zinc-100 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="p-2 bg-white rounded-lg border border-zinc-200 shrink-0">
                            <FileText className="h-5 w-5 text-zinc-500" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-zinc-900 text-sm truncate">{file.nome}</p>
                            <p className={STYLES.small}>
                              {file.tamanho ?? '—'} • {file.autor?.name ?? '—'} •{' '}
                              {new Date(file.criadoEm).toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {(isPreviewableImage(file.nome, file.tipo) || isPreviewablePdf(file.nome)) && file.url ? (
                            <button
                              type="button"
                              title="Pré-visualizar"
                              onClick={() => handlePreviewTaskAttachment(file)}
                              className="p-2 rounded-lg hover:bg-white text-zinc-500 hover:text-zinc-800 transition-colors"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            title="Baixar"
                            onClick={() => handleDownloadTaskAttachment(file)}
                            disabled={!file.url}
                            className="p-2 rounded-lg hover:bg-white text-zinc-500 hover:text-zinc-800 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Excluir"
                            onClick={() => handleDeleteTaskAttachment(file)}
                            className="p-2 rounded-lg hover:bg-white text-zinc-500 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-zinc-400">
                    <Paperclip className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>Nenhum arquivo anexado</p>
                  </div>
                )}
              </div>
            )}

            {detailTab === 'pessoas' && (
              <div className="space-y-4">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowAddMember((open) => !open)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-dashed border-zinc-300 text-zinc-600 text-sm hover:border-zinc-400 hover:bg-zinc-50 transition-colors"
                  >
                    <UserPlus className="h-4 w-4" />
                    Adicionar pessoa
                  </button>

                  {showAddMember && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setShowAddMember(false)} />
                      <div className="absolute left-0 top-full mt-2 w-72 bg-white border border-zinc-200 rounded-xl shadow-xl z-20 overflow-hidden flex flex-col">
                        <p className="px-3 pt-3 pb-1 text-xs text-zinc-500">
                          Selecione uma ou mais pessoas e confirme com <span className="font-medium">Salvar</span> no rodapé
                        </p>
                        <div className="max-h-56 overflow-y-auto py-1">
                          {responsaveis
                            .filter(
                              (r) =>
                                !pendingAddMemberIds.includes(r.id) &&
                                !selectedTask.membros?.some((m) => m.id === r.id) &&
                                r.id !== selectedTask.responsavel?.id
                            )
                            .map((person) => (
                              <button
                                key={person.id}
                                type="button"
                                onClick={() => {
                                  setPendingAddMemberIds((prev) => [...prev, person.id]);
                                }}
                                className="w-full flex items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-zinc-50"
                              >
                                <Avatar
                                  src={members.find((m) => m.userId === person.id)?.user?.picture}
                                  initials={person.name.slice(0, 2).toUpperCase()}
                                  alt={person.name}
                                  size="sm"
                                />
                                <span className="text-sm text-zinc-700">{person.name}</span>
                              </button>
                            ))}
                          {responsaveis.filter(
                            (r) =>
                              !pendingAddMemberIds.includes(r.id) &&
                              !selectedTask.membros?.some((m) => m.id === r.id) &&
                              r.id !== selectedTask.responsavel?.id
                          ).length === 0 && (
                            <p className="px-4 py-2 text-sm text-zinc-400">Todos já foram adicionados</p>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {pendingAddMemberIds.length > 0 ? (
                  <div className="space-y-2">
                    {pendingAddMemberIds.map((pid) => {
                      const pend = responsaveis.find((r) => r.id === pid);
                      if (!pend) return null;
                      return (
                        <div
                          key={pid}
                          className="flex items-center justify-between p-3 bg-zinc-50 border-2 border-dashed border-zinc-300 rounded-xl"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar
                              src={members.find((m) => m.userId === pend.id)?.user?.picture}
                              initials={pend.name.slice(0, 2).toUpperCase()}
                              alt={pend.name}
                              size="md"
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-zinc-900 text-sm truncate">{pend.name}</p>
                              <p className={clsx(STYLES.small, 'text-amber-700')}>
                                Será colaborador ao clicar em Salvar
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAddMemberIds((prev) => prev.filter((id) => id !== pid))
                            }
                            className="p-2 rounded-lg hover:bg-white text-zinc-400 hover:text-red-500 transition-colors shrink-0"
                            aria-label={`Remover ${pend.name} da seleção`}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {(() => {
                  const colaboradoresList = (selectedTask.membros ?? []).filter(
                    (m) => m.id !== selectedTask.responsavel?.id
                  );
                  const totalmenteVazio =
                    !selectedTask.responsavel &&
                    colaboradoresList.length === 0 &&
                    pendingAddMemberIds.length === 0;

                  if (totalmenteVazio) {
                    return (
                      <div className="text-center py-8 text-zinc-400">
                        <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                        <p>Nenhuma pessoa atribuída</p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-5">
                      <div className="space-y-2">
                        <p className={clsx(STYLES.small, 'font-medium text-zinc-500')}>Responsável</p>
                        {selectedTask.responsavel ? (
                          <div className="flex items-center gap-3 p-3 bg-zinc-50 rounded-xl border border-zinc-200/80">
                            <Avatar
                              src={
                                members.find((m) => m.userId === selectedTask.responsavel!.id)?.user
                                  ?.picture
                              }
                              initials={selectedTask.responsavel.name.slice(0, 2).toUpperCase()}
                              alt={selectedTask.responsavel.name}
                              size="md"
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-zinc-900 text-sm truncate">
                                {selectedTask.responsavel.name}
                              </p>
                              <p className={STYLES.small}>Responsável pela tarefa</p>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-zinc-400 px-1">Sem responsável definido</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <p className={clsx(STYLES.small, 'font-medium text-zinc-500')}>
                          Colaboradores
                        </p>
                        {colaboradoresList.length > 0 ? (
                          colaboradoresList.map((member) => (
                            <div
                              key={member.id}
                              className="flex items-center justify-between p-3 bg-zinc-50 rounded-xl"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <Avatar
                                  src={(member as TaskMember & { picture?: string | null }).picture}
                                  initials={member.name.slice(0, 2).toUpperCase()}
                                  alt={member.name}
                                  size="md"
                                />
                                <div className="min-w-0">
                                  <p className="font-medium text-zinc-900 text-sm truncate">
                                    {member.name}
                                  </p>
                                  <p className={STYLES.small}>{member.role}</p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveMember(member.id)}
                                className="p-2 rounded-lg hover:bg-white text-zinc-400 hover:text-red-500 transition-colors shrink-0"
                                aria-label={`Remover ${member.name}`}
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-zinc-400 px-1">Nenhum colaborador</p>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-6 border-t border-zinc-200 bg-zinc-50">
            <button
              onClick={() => handleDeleteTask(selectedTask.id)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-red-600 text-sm font-medium hover:bg-red-50 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              Excluir tarefa
            </button>
            <div className="flex items-center gap-3">
              {detailTab === 'detalhes' && (
                editMode ? (
                  <>
                    <button
                      onClick={() => setEditMode(false)}
                      className="px-4 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-white transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleSaveEdit}
                      disabled={!editForm.titulo.trim()}
                      className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50"
                    >
                      Salvar
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setEditMode(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors"
                  >
                    <Pencil className="h-4 w-4" />
                    Editar
                  </button>
                )
              )}
              {detailTab !== 'detalhes' && (
                <>
                  <button
                    type="button"
                    onClick={handleFooterCancelarNaoDetalhes}
                    disabled={detailTab === 'pessoas' && savingCollaborator}
                    className="px-4 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-white transition-colors disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleFooterSalvarNaoDetalhes()}
                    disabled={detailTab === 'pessoas' && savingCollaborator}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:pointer-events-none"
                  >
                    {detailTab === 'pessoas' && savingCollaborator ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      <CheckCircle className="h-4 w-4" />
                    )}
                    Salvar
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
        </div>
      </div>

      {attachmentPreview && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4 bg-black/60"
          style={{ zIndex: isExpanded ? 10000000 : 100000 }}
          role="dialog"
          aria-modal="true"
          aria-label="Pré-visualização do anexo"
          onClick={() => setAttachmentPreview(null)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-200">
              <p className="text-sm font-medium text-zinc-900 truncate">{attachmentPreview.file.nome}</p>
              <button
                type="button"
                onClick={() => setAttachmentPreview(null)}
                className="p-2 rounded-lg hover:bg-zinc-100 text-zinc-500"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-zinc-100 min-h-[240px] flex items-center justify-center p-4">
              {isPreviewableImage(attachmentPreview.file.nome, attachmentPreview.file.tipo) ? (
                <img
                  src={attachmentPreview.url}
                  alt=""
                  className="max-w-full max-h-[min(75vh,800px)] object-contain rounded-lg shadow-sm"
                />
              ) : isPreviewablePdf(attachmentPreview.file.nome) ? (
                <iframe
                  title={attachmentPreview.file.nome}
                  src={attachmentPreview.url}
                  className="w-full min-h-[75vh] rounded-lg border border-zinc-200 bg-white"
                />
              ) : (
                <p className="text-sm text-zinc-600 text-center px-4">
                  Pré-visualização não disponível para este tipo. Use Baixar ou abra em nova aba.
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2 px-4 py-3 border-t border-zinc-200 bg-white">
              <button
                type="button"
                onClick={() => handleDownloadTaskAttachment(attachmentPreview.file)}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800"
              >
                <Download className="h-4 w-4" />
                Baixar
              </button>
            </div>
          </div>
        </div>
      )}
      </>
      , document.body
    );
  };

  const renderListSortHeader = (column: ListSortColumn, label: React.ReactNode, thClassName?: string) => {
    const active = listSort.column === column;
    const dir = listSort.direction;
    const labelStr =
      typeof label === 'string' ? label : column === 'numero' ? 'número do ticket' : 'coluna';
    return (
      <th
        className={clsx(
          'text-left px-4 py-3 text-zinc-700',
          DesignTokens.typography.label,
          thClassName
        )}
      >
        <button
          type="button"
          onClick={() => handleListSortClick(column)}
          className={clsx(
            'inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 -ml-1',
            'hover:bg-zinc-200/80 text-zinc-700 transition-colors',
            DesignTokens.typography.label
          )}
          title={`Ordenar por ${labelStr} (${active ? (dir === 'asc' ? 'crescente' : 'decrescente') : 'crescente ao trocar de coluna'})`}
          aria-label={`Ordenar por ${labelStr}`}
          aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
        >
          {label}
          {!active && (
            <ArrowDownUp className="h-3.5 w-3.5 flex-shrink-0 text-zinc-400" aria-hidden />
          )}
          {active && dir === 'asc' && (
            <ArrowUpNarrowWide className="h-3.5 w-3.5 flex-shrink-0 text-zinc-700" aria-hidden />
          )}
          {active && dir === 'desc' && (
            <ArrowDownWideNarrow className="h-3.5 w-3.5 flex-shrink-0 text-zinc-700" aria-hidden />
          )}
        </button>
      </th>
    );
  };

  const renderContent = () => (
    <>
      {view === 'lista' ? (
        <section className={containerClass}>
          {renderTarefasScreenActions()}
          {renderControls()}
          <div className="mt-6">
          {loadingTasks ? (
            <div className="flex items-center justify-center py-12 gap-2 text-zinc-400">
              <RefreshCw className="h-5 w-5 animate-spin" />
              <span>Carregando tarefas...</span>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="h-12 w-12 text-zinc-300 mx-auto mb-3" />
              <p className={DesignTokens.typography.bodySecondary}>Nenhuma tarefa encontrada.</p>
              <button
                onClick={() => setShowNewTaskModal(true)}
                className={clsx(DesignTokens.button.secondary, 'mt-4')}
              >
                <Plus className="h-4 w-4" />
                Criar tarefa
              </button>
            </div>
          ) : (
            <>
              <div className="mb-4">
                <h3 className={`${DesignTokens.typography.sectionTitle} text-zinc-900`}>
                  {listSectionTitle}{' '}
                  <span className="text-zinc-600 font-semibold">
                    (
                    {filteredTasks.length}
                    {filteredTasks.length !== tasks.length
                      ? ` de ${tasks.length}`
                      : ''}
                    )
                  </span>
                </h3>
                {filteredTasks.length < tasks.length && (
                  <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500 mt-1.5')}>
                    Nenhuma demanda foi removida — apenas o filtro está ativo. Clique em{' '}
                    <strong className="text-zinc-700">Todas as tarefas</strong> para listar as {tasks.length} do projeto.
                  </p>
                )}
              </div>
              <div className="overflow-x-auto rounded-xl border border-zinc-200">
                <table className="w-full">
                <thead className="bg-zinc-50">
                  <tr className="border-b border-zinc-200">
                    {renderListSortHeader('numero', '#', 'w-28')}
                    <th className={`text-left px-4 py-3 ${DesignTokens.typography.label} text-zinc-700`}>Tarefa</th>
                    {renderListSortHeader('status', 'Status')}
                    {renderListSortHeader('prioridade', 'Prioridade')}
                    {renderListSortHeader('responsavel', 'Responsável')}
                    {renderListSortHeader('prazo', 'Prazo')}
                    <th className="w-12"></th>
                  </tr>
                </thead>
                <tbody>
                  {sortedTasksForList.map(renderTaskRow)}
                </tbody>
              </table>
            </div>
            </>
          )}
          </div>
        </section>
      ) : (
        <section className={containerClass}>
          {renderTarefasScreenActions()}
          {renderControls()}
          <div className={`grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 ${DesignTokens.spacing.gap} mt-6`}>
            {KANBAN_COLUMNS.map((status) => {
              const config = STATUS_CONFIG[status];
              const StatusIcon = config.icon;
              const columnTasks = tasksByStatus[status];

              return (
                <div key={status} className={clsx('rounded-2xl p-4 border-2', config.columnBg, config.border)}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className={clsx('p-1.5 rounded-lg', config.bg)}>
                        <StatusIcon className={clsx('h-4 w-4', config.color)} />
                      </div>
                      <span className={clsx('font-semibold text-sm', config.color)}>{config.label}</span>
                    </div>
                    <span className={clsx('px-2.5 py-1 rounded-lg text-xs font-bold', config.bg, config.color)}>
                      {columnTasks.length}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {columnTasks.map(renderKanbanCard)}
                    <button
                      onClick={() => {
                        setNewTaskStatus(status);
                        setShowNewTaskModal(true);
                      }}
                      className={clsx(
                        'w-full py-2.5 rounded-xl border-2 border-dashed text-sm font-medium transition-all duration-200',
                        config.border.replace('border-', 'border-'),
                        config.color,
                        'hover:bg-white/80'
                      )}
                    >
                      + Adicionar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </>
  );

  if (isExpanded) {
    return createPortal(
      <>
        <div 
          className="fixed top-0 left-0 w-screen h-screen bg-white overflow-auto"
          style={{ zIndex: 99999 }}
        >
          <div className="w-full min-h-full p-6">
            {renderContent()}
          </div>
        </div>
        
        {/* Modais continuam funcionando no modo expandido */}
        {showNewTaskModal && renderNewTaskModal()}
        {renderTaskDetailPanel()}
        {showFilterDropdown && (
          <div 
            className="fixed top-0 left-0 w-screen h-screen" 
            style={{ zIndex: 99998 }}
            onClick={() => setShowFilterDropdown(false)} 
          />
        )}
      </>,
      document.body
    );
  }

  return (
    <div className={`${DesignTokens.spacing.section} lg:${DesignTokens.spacing.sectionLarge}`}>
      {renderContent()}

      {/* Modal Nova Tarefa */}
      {showNewTaskModal && renderNewTaskModal()}

      {/* Painel de Detalhes da Tarefa */}
      {renderTaskDetailPanel()}

    </div>
  );

  function renderNewTaskModal() {
    return createPortal(
      <div 
        className="fixed bg-black/50 overflow-y-auto"
        style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, width: '100vw', height: '100vh', zIndex: isExpanded ? 999999 : 9999, margin: 0 }}
      >
        <div className="min-h-full flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between p-6 border-b border-zinc-200">
            <h2 className="text-lg font-semibold text-zinc-900">Nova Tarefa</h2>
            <button
              onClick={() => setShowNewTaskModal(false)}
              className="p-2 rounded-xl hover:bg-zinc-100 text-zinc-500 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className={STYLES.label}>Título *</label>
              <input
                type="text"
                value={newTask.titulo}
                onChange={(e) => setNewTask({ ...newTask, titulo: e.target.value })}
                className={clsx(STYLES.input, 'mt-1')}
                placeholder="Ex: Implementar funcionalidade X"
              />
            </div>
            <div>
              <label className={STYLES.label}>Descrição</label>
              <textarea
                value={newTask.descricao}
                onChange={(e) => setNewTask({ ...newTask, descricao: e.target.value })}
                className={clsx(STYLES.input, 'mt-1 resize-none')}
                rows={3}
                placeholder="Descreva a tarefa..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={STYLES.label}>Status</label>
                <select
                  value={newTaskStatus}
                  onChange={(e) => setNewTaskStatus(e.target.value as TaskStatus)}
                  className={clsx(STYLES.input, 'mt-1')}
                >
                  {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                    <option key={key} value={key}>{config.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={STYLES.label}>Prioridade</label>
                <select
                  value={newTask.prioridade}
                  onChange={(e) => setNewTask({ ...newTask, prioridade: e.target.value as TaskPriority })}
                  className={clsx(STYLES.input, 'mt-1')}
                >
                  {Object.entries(PRIORITY_CONFIG).map(([key, config]) => (
                    <option key={key} value={key}>{config.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={STYLES.label}>Responsável</label>
                <select
                  value={newTask.responsavelId}
                  onChange={(e) => setNewTask({ ...newTask, responsavelId: e.target.value })}
                  className={clsx(STYLES.input, 'mt-1')}
                >
                  <option value="">Selecione...</option>
                  {responsaveis.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={STYLES.label}>Prazo</label>
                <input
                  type="date"
                  value={newTask.prazo}
                  onChange={(e) => setNewTask({ ...newTask, prazo: e.target.value })}
                  className={clsx(STYLES.input, 'mt-1')}
                />
              </div>
            </div>
            <div>
              <label className={STYLES.label}>Tags (separadas por vírgula)</label>
              <input
                type="text"
                value={newTask.tags}
                onChange={(e) => setNewTask({ ...newTask, tags: e.target.value })}
                className={clsx(STYLES.input, 'mt-1')}
                placeholder="Ex: frontend, urgente, bug"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 p-6 border-t border-zinc-200">
            <button
              onClick={() => setShowNewTaskModal(false)}
              className="px-4 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleCreateTask}
              disabled={!newTask.titulo.trim() || creatingTask}
              className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {creatingTask ? 'Criando...' : 'Criar tarefa'}
            </button>
          </div>
        </div>
        </div>
      </div>
      , document.body
    );
  }
}
