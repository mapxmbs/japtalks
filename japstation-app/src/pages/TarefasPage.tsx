import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckSquare, ListTodo, LayoutGrid, AlertTriangle, Calendar, FolderKanban, X, Flag, Users, Tag, UserPlus, Send, Edit, Plus, CheckCircle2, MoreHorizontal, Search, ChevronDown, MessageSquare, Paperclip, FileText, Download, Upload, Filter, CheckCircle, Trash2, ArrowRightLeft, Check } from 'lucide-react';
import clsx from 'clsx';
import { Avatar } from '@/components/ui/Avatar';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';

const TABS = [
  { id: 'minhas', label: 'Minhas tarefas', icon: CheckSquare },
  { id: 'criadas', label: 'Criadas por mim', icon: UserPlus },
  { id: 'vencidas', label: 'Prazos vencidos', icon: AlertTriangle },
  { id: 'delegadas-para', label: 'Delegadas para mim', icon: Send },
  { id: 'delegadas-por', label: 'Delegadas por mim', icon: ListTodo },
  { id: 'concluidas', label: 'Concluídas', icon: CheckCircle },
] as const;

type TabId = (typeof TABS)[number]['id'];
type Relevancia = 'ALTA' | 'MEDIA' | 'BAIXA';

interface TaskNote {
  id: string;
  content: string;
  author: string;
  createdAt: string;
  relevancia: Relevancia;
  taskId: string; // ID da tarefa à qual a nota pertence
}

interface TaskFile {
  id: string;
  name: string;
  size: string;
  type: string;
  uploadedBy: string;
  uploadedAt: string;
  taskId: string; // ID da tarefa à qual o arquivo pertence
  url?: string;
}

interface MockTask {
  id: string;
  titulo: string;
  descricao?: string;
  status: string;
  prazo: string | null;
  dataInicio?: string | null;
  dataFim?: string | null;
  projetoId: string;
  projetoNome: string;
  moduloId?: string | null;
  moduloNome?: string | null;
  projetoPaiId?: string | null;
  projetoPaiNome?: string | null;
  responsavel: string;
  criadoPor: string; // Quem criou a tarefa
  delegadoPor?: string; // Quem delegou (para tarefas delegadas para mim)
  prioridade: 'BAIXA' | 'MEDIA' | 'ALTA';
  tags?: string[];
  criadoEm?: string;
  notas?: TaskNote[];
  arquivos?: TaskFile[];
}

const NOW = new Date();
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 24 * 60 * 60 * 1000);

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

const RELEVANCIA_CONFIG: Record<Relevancia, { label: string; color: string; bg: string; border: string }> = {
  ALTA: { label: 'Alta', color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200' },
  MEDIA: { label: 'Média', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' },
  BAIXA: { label: 'Baixa', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
};

const MOCK_RESPONSAVEIS = [
  { id: 'u1', name: 'Você' },
  { id: 'u2', name: 'Maria Silva' },
  { id: 'u3', name: 'João Santos' },
  { id: 'u4', name: 'Ana Costa' },
  { id: 'u5', name: 'Carlos Mendes' },
];

// Dados mockados de projetos e módulos
interface MockProject {
  id: string;
  nome: string;
  modulos: MockModule[];
}

interface MockModule {
  id: string;
  nome: string;
  projetoId: string;
}

const MOCK_PROJETOS: MockProject[] = [
  {
    id: 'p1',
    nome: 'Sistema de Pagamentos',
    modulos: [
      { id: 'm1', nome: 'Backend', projetoId: 'p1' },
      { id: 'm2', nome: 'Frontend', projetoId: 'p1' },
      { id: 'm3', nome: 'Mobile', projetoId: 'p1' },
    ],
  },
  {
    id: 'p2',
    nome: 'Portal do Cliente',
    modulos: [
      { id: 'm4', nome: 'Dashboard', projetoId: 'p2' },
      { id: 'm5', nome: 'Perfil', projetoId: 'p2' },
      { id: 'm6', nome: 'Configurações', projetoId: 'p2' },
    ],
  },
  {
    id: 'p3',
    nome: 'App Mobile V2',
    modulos: [
      { id: 'm7', nome: 'iOS', projetoId: 'p3' },
      { id: 'm8', nome: 'Android', projetoId: 'p3' },
    ],
  },
  {
    id: 'p4',
    nome: 'Dashboard Executivo',
    modulos: [
      { id: 'm9', nome: 'Relatórios', projetoId: 'p4' },
      { id: 'm10', nome: 'Analytics', projetoId: 'p4' },
    ],
  },
  {
    id: 'p5',
    nome: 'API de Integração',
    modulos: [
      { id: 'm11', nome: 'Gateway', projetoId: 'p5' },
      { id: 'm12', nome: 'Webhooks', projetoId: 'p5' },
    ],
  },
];

/** Dados fictícios de tarefas para visualização em todas as abas */
function getMockTasks(): MockTask[] {
  return [
    { 
      id: 't1', 
      titulo: 'Revisar especificação da API', 
      descricao: 'Revisar e validar a especificação da API de pagamentos, garantindo que todos os endpoints estejam documentados corretamente.',
      status: 'EM_ANDAMENTO', 
      prazo: iso(addDays(NOW, 2)),
      dataInicio: iso(addDays(NOW, -3)),
      dataFim: iso(addDays(NOW, 2)),
      projetoId: 'p1',
      projetoNome: 'API de Pagamentos', 
      projetoPaiId: 'p1',
      projetoPaiNome: 'Sistema de Pagamentos',
      moduloId: 'm1',
      moduloNome: 'Backend',
      responsavel: 'Você', 
      criadoPor: 'Maria Silva',
      delegadoPor: 'Maria Silva',
      prioridade: 'ALTA',
      tags: ['backend', 'api', 'documentação'],
      criadoEm: iso(addDays(NOW, -5)),
      notas: [],
      arquivos: [],
    },
    { 
      id: 't2', 
      titulo: 'Implementar endpoint de listagem', 
      descricao: 'Criar o endpoint GET /api/payments para listar pagamentos com filtros e paginação.',
      status: 'EM_ANDAMENTO', 
      prazo: iso(addDays(NOW, 5)),
      dataInicio: iso(addDays(NOW, -1)),
      dataFim: iso(addDays(NOW, 5)),
      projetoId: 'p1',
      projetoNome: 'API de Pagamentos', 
      responsavel: 'Você', 
      criadoPor: 'Você',
      prioridade: 'MEDIA',
      tags: ['backend', 'api'],
      criadoEm: iso(addDays(NOW, -3)),
      notas: [],
      arquivos: [],
    },
    { 
      id: 't3', 
      titulo: 'Testes E2E do fluxo de login', 
      status: 'NAO_INICIADA', 
      prazo: iso(addDays(NOW, 7)),
      dataInicio: null,
      dataFim: iso(addDays(NOW, 7)),
      projetoId: 'p2',
      projetoNome: 'Portal do Cliente', 
      responsavel: 'Você', 
      criadoPor: 'Você',
      prioridade: 'MEDIA',
      tags: ['testes', 'e2e'],
      criadoEm: iso(addDays(NOW, -2)),
      notas: [],
      arquivos: [],
    },
    { 
      id: 't4', 
      titulo: 'Documentar decisões de arquitetura', 
      descricao: 'Documentar as decisões arquiteturais tomadas durante o desenvolvimento do portal.',
      status: 'EM_REVISAO', 
      prazo: iso(addDays(NOW, -1)),
      dataInicio: iso(addDays(NOW, -5)),
      dataFim: iso(addDays(NOW, -1)),
      projetoId: 'p2',
      projetoNome: 'Portal do Cliente',
      projetoPaiId: 'p2',
      projetoPaiNome: 'Portal do Cliente',
      moduloId: 'm4',
      moduloNome: 'Dashboard',
      responsavel: 'Você', 
      criadoPor: 'Ana Costa',
      delegadoPor: 'Ana Costa',
      prioridade: 'BAIXA',
      tags: ['documentação'],
      criadoEm: iso(addDays(NOW, -7)),
      notas: [],
      arquivos: [],
    },
    { 
      id: 't5', 
      titulo: 'Configurar pipeline CI/CD', 
      status: 'EM_ANDAMENTO', 
      prazo: iso(addDays(NOW, -3)),
      dataInicio: iso(addDays(NOW, -10)),
      dataFim: iso(addDays(NOW, -3)),
      projetoId: 'p3',
      projetoNome: 'App Mobile V2', 
      responsavel: 'Você', 
      criadoPor: 'Você',
      prioridade: 'ALTA',
      tags: ['devops', 'ci/cd'],
      criadoEm: iso(addDays(NOW, -10)),
      notas: [],
      arquivos: [],
    },
    { 
      id: 't6', 
      titulo: 'Ajustes de layout no dashboard', 
      status: 'NAO_INICIADA', 
      prazo: iso(addDays(NOW, -2)),
      dataInicio: null,
      dataFim: iso(addDays(NOW, -2)),
      projetoId: 'p4',
      projetoNome: 'Dashboard Executivo', 
      responsavel: 'Maria Silva', 
      criadoPor: 'Você',
      prioridade: 'MEDIA',
      tags: ['frontend', 'ui'],
      criadoEm: iso(addDays(NOW, -4)),
      notas: [],
      arquivos: [],
    },
    { 
      id: 't7', 
      titulo: 'Integrar gateway de pagamento', 
      status: 'EM_ANDAMENTO', 
      prazo: iso(addDays(NOW, 4)),
      dataInicio: iso(addDays(NOW, -2)),
      dataFim: iso(addDays(NOW, 4)),
      projetoId: 'p1',
      projetoNome: 'API de Pagamentos', 
      responsavel: 'João Santos', 
      criadoPor: 'João Santos',
      prioridade: 'ALTA',
      tags: ['backend', 'integração'],
      criadoEm: iso(addDays(NOW, -6)),
      notas: [],
      arquivos: [],
    },
    { 
      id: 't8', 
      titulo: 'Reunião de alinhamento semanal', 
      status: 'CONCLUIDA', 
      prazo: iso(NOW),
      dataInicio: iso(addDays(NOW, -7)),
      dataFim: iso(NOW),
      projetoId: 'p2',
      projetoNome: 'Portal do Cliente', 
      responsavel: 'Você', 
      criadoPor: 'Você',
      prioridade: 'BAIXA',
      tags: ['reunião'],
      criadoEm: iso(addDays(NOW, -7)),
      notas: [],
      arquivos: [],
    },
    { 
      id: 't9', 
      titulo: 'Criar documentação da API', 
      descricao: 'Documentar todos os endpoints da API de pagamentos com exemplos de requisição e resposta.',
      status: 'NAO_INICIADA', 
      prazo: iso(addDays(NOW, 10)),
      dataInicio: null,
      dataFim: iso(addDays(NOW, 10)),
      projetoId: 'p1',
      projetoNome: 'API de Pagamentos',
      projetoPaiId: 'p1',
      projetoPaiNome: 'Sistema de Pagamentos',
      moduloId: 'm2',
      moduloNome: 'Frontend',
      responsavel: 'Você', 
      criadoPor: 'Maria Silva',
      delegadoPor: 'Maria Silva',
      prioridade: 'MEDIA',
      tags: ['documentação', 'api'],
      criadoEm: iso(addDays(NOW, -1)),
      notas: [],
      arquivos: [],
    },
    { 
      id: 't10', 
      titulo: 'Implementar autenticação JWT', 
      status: 'EM_ANDAMENTO', 
      prazo: iso(addDays(NOW, 6)),
      dataInicio: iso(addDays(NOW, -3)),
      dataFim: iso(addDays(NOW, 6)),
      projetoId: 'p2',
      projetoNome: 'Portal do Cliente',
      projetoPaiId: 'p2',
      projetoPaiNome: 'Portal do Cliente',
      moduloId: 'm5',
      moduloNome: 'Perfil',
      responsavel: 'Ana Costa', 
      criadoPor: 'Você',
      prioridade: 'ALTA',
      tags: ['backend', 'auth'],
      criadoEm: iso(addDays(NOW, -3)),
      notas: [],
      arquivos: [],
    },
  ];
}

export const TarefasPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const viewFromUrl = searchParams.get('view') as TabId | null;
  const initialTab: TabId = viewFromUrl && TABS.some((t) => t.id === viewFromUrl) ? viewFromUrl : 'minhas';
  const [tab, setTab] = useState<TabId>(initialTab);
  const [selectedTask, setSelectedTask] = useState<MockTask | null>(null);
  const [tasks, setTasks] = useState<MockTask[]>([]);
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState<Partial<MockTask>>({});
  
  // Estados para notas e arquivos
  const [showAddNoteModal, setShowAddNoteModal] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNoteRelevancia, setNewNoteRelevancia] = useState<Relevancia | ''>('');
  const [showAddFileModal, setShowAddFileModal] = useState(false);
  const [fileInputRef, setFileInputRef] = useState<HTMLInputElement | null>(null);
  
  // Estado de seleção em massa
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkStatusMenu, setShowBulkStatusMenu] = useState(false);
  const bulkStatusRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    setTasks(getMockTasks());
  }, []);

  const hoje = iso(NOW);
  
  // Filtros por categoria
  const minhas = useMemo(() => tasks.filter((t) => t.responsavel === 'Você' && t.status !== 'CONCLUIDA'), [tasks]);
  const criadas = useMemo(() => tasks.filter((t) => t.criadoPor === 'Você'), [tasks]);
  const vencidas = useMemo(() => tasks.filter((t) => t.prazo && t.prazo < hoje && t.status !== 'CONCLUIDA'), [tasks, hoje]);
  const delegadasPara = useMemo(() => tasks.filter((t) => t.responsavel === 'Você' && t.criadoPor !== 'Você'), [tasks]);
  const delegadasPor = useMemo(() => tasks.filter((t) => t.responsavel !== 'Você' && t.criadoPor === 'Você'), [tasks]);
  const concluidas = useMemo(() => tasks.filter((t) => t.responsavel === 'Você' && t.status === 'CONCLUIDA'), [tasks]);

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
        t.projetoNome.toLowerCase().includes(q) ||
        t.responsavel.toLowerCase().includes(q) ||
        (t.moduloNome?.toLowerCase().includes(q) ?? false)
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
    
    // Filtro por data de fim
    if (filters.dataFim) {
      filtered = filtered.filter(t => {
        if (!t.dataFim) return false;
        return t.dataFim <= filters.dataFim!;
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

  const handleBulkComplete = () => {
    setTasks(tasks.map(t => selectedIds.has(t.id) ? { ...t, status: 'CONCLUIDA' } : t));
    setSelectedIds(new Set());
  };

  const handleBulkDelete = () => {
    setTasks(tasks.filter(t => !selectedIds.has(t.id)));
    setSelectedIds(new Set());
  };

  const handleBulkStatusChange = (newStatus: string) => {
    setTasks(tasks.map(t => selectedIds.has(t.id) ? { ...t, status: newStatus } : t));
    setSelectedIds(new Set());
    setShowBulkStatusMenu(false);
  };

  // Handlers
  const handleMarkComplete = (taskId: string) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, status: 'CONCLUIDA' } : t));
  };

  const handleEdit = (task: MockTask) => {
    setSelectedTask(task);
    // Encontrar projetoPaiId e moduloId baseado nos nomes
    const projetoPai = MOCK_PROJETOS.find((p) => p.nome === task.projetoPaiNome);
    const modulo = projetoPai?.modulos.find((m) => m.nome === task.moduloNome);
    
    setEditForm({
      titulo: task.titulo,
      descricao: task.descricao,
      status: task.status,
      prioridade: task.prioridade,
      prazo: task.prazo,
      dataInicio: task.dataInicio,
      dataFim: task.dataFim,
      projetoPaiId: projetoPai?.id || task.projetoPaiId,
      moduloId: modulo?.id || task.moduloId,
    });
    setEditMode(true);
  };

  const handleSaveEdit = () => {
    if (!selectedTask || !editForm.titulo || !editForm.projetoPaiId) return;
    
    const projetoSelecionado = MOCK_PROJETOS.find((p) => p.id === editForm.projetoPaiId);
    const modulosDisponiveis = projetoSelecionado?.modulos || [];
    const moduloSelecionado = modulosDisponiveis.find((m) => m.id === editForm.moduloId);
    
    setTasks(tasks.map(t => 
      t.id === selectedTask.id 
        ? { 
            ...t, 
            ...editForm,
            projetoPaiNome: projetoSelecionado?.nome || t.projetoPaiNome,
            moduloNome: moduloSelecionado?.nome || null,
          } 
        : t
    ));
    setEditMode(false);
    setSelectedTask(null);
    setEditForm({});
  };

  const handleCancelEdit = () => {
    setEditMode(false);
    setSelectedTask(null);
    setEditForm({});
  };

  const handleCreateTask = (newTask: Partial<MockTask>) => {
    const projetoSelecionado = MOCK_PROJETOS.find((p) => p.id === newTask.projetoPaiId);
    const modulosDisponiveis = projetoSelecionado?.modulos || [];
    const moduloSelecionado = modulosDisponiveis.find((m) => m.id === newTask.moduloId);
    
    const task: MockTask = {
      id: `t${Date.now()}`,
      titulo: newTask.titulo || '',
      descricao: newTask.descricao,
      status: newTask.status || 'NAO_INICIADA',
      prazo: newTask.prazo || null,
      dataInicio: newTask.dataInicio || null,
      dataFim: newTask.dataFim || null,
      projetoId: newTask.projetoId || projetoSelecionado?.id || 'p1',
      projetoNome: newTask.projetoNome || projetoSelecionado?.nome || 'Novo Projeto',
      moduloId: newTask.moduloId,
      moduloNome: moduloSelecionado?.nome || null,
      projetoPaiId: newTask.projetoPaiId,
      projetoPaiNome: projetoSelecionado?.nome || null,
      responsavel: newTask.responsavel || 'Você',
      criadoPor: 'Você',
      prioridade: newTask.prioridade || 'MEDIA',
      tags: newTask.tags,
      criadoEm: iso(NOW),
      notas: [],
      arquivos: [],
    };
    setTasks([...tasks, task]);
    setShowNewTaskModal(false);
  };

  // Handlers para notas
  const handleAddNote = () => {
    if (!selectedTask || !newNoteContent.trim() || !newNoteRelevancia) return;
    
    const note: TaskNote = {
      id: `note-${Date.now()}`,
      content: newNoteContent.trim(),
      author: 'Você',
      createdAt: new Date().toISOString(),
      relevancia: newNoteRelevancia as Relevancia,
      taskId: selectedTask.id,
    };
    
    const updatedTasks = tasks.map(t => 
      t.id === selectedTask.id 
        ? { ...t, notas: [...(t.notas || []), note] }
        : t
    );
    
    setTasks(updatedTasks);
    
    // Atualizar tarefa selecionada com os dados atualizados
    const updatedTask = updatedTasks.find(t => t.id === selectedTask.id);
    if (updatedTask) {
      setSelectedTask(updatedTask);
    }
    
    // Limpar formulário
    setNewNoteContent('');
    setNewNoteRelevancia('');
    setShowAddNoteModal(false);
  };

  // Handlers para arquivos
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedTask || !e.target.files || e.target.files.length === 0) return;
    
    const file = e.target.files[0];
    const fileSize = file.size > 1024 * 1024 
      ? (file.size / (1024 * 1024)).toFixed(2) + ' MB'
      : (file.size / 1024).toFixed(2) + ' KB';
    
    const taskFile: TaskFile = {
      id: `file-${Date.now()}`,
      name: file.name,
      size: fileSize,
      type: file.type || 'application/octet-stream',
      uploadedBy: 'Você',
      uploadedAt: new Date().toISOString(),
      taskId: selectedTask.id,
      url: URL.createObjectURL(file), // URL temporária para preview
    };
    
    const updatedTasks = tasks.map(t => 
      t.id === selectedTask.id 
        ? { ...t, arquivos: [...(t.arquivos || []), taskFile] }
        : t
    );
    
    setTasks(updatedTasks);
    
    // Atualizar tarefa selecionada com os dados atualizados
    const updatedTask = updatedTasks.find(t => t.id === selectedTask.id);
    if (updatedTask) {
      setSelectedTask(updatedTask);
    }
    
    // Limpar input
    if (e.target) e.target.value = '';
    setShowAddFileModal(false);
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
        showPrimaryAction={true}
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
                <button
                  onClick={handleBulkDelete}
                  className={clsx(DesignTokens.button.danger, 'text-sm')}
                >
                  <Trash2 className="w-4 h-4" />
                  Excluir
                </button>
              </div>
            </div>
          )}
          {listToShow.length === 0 ? (
            <div className={clsx(DesignTokens.border.radius, DesignTokens.border.strong, "border-dashed", DesignTokens.border.default, "flex items-center justify-center", DesignTokens.bg.secondary, "min-h-[240px]", DesignTokens.animation.transition)}>
              <div className={clsx("text-center", DesignTokens.text.tertiary)}>
                <CheckSquare className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p className={clsx(DesignTokens.typography.body, DesignTokens.text.secondary, "font-medium")}>Nenhuma tarefa nesta visualização.</p>
              </div>
            </div>
          ) : (
            <ul className={DesignTokens.spacing.section}>
              {listToShow.map((task) => {
                const estaVencida = task.prazo && task.prazo < hoje && task.status !== 'CONCLUIDA';
                const podeEditar = task.responsavel === 'Você' || task.criadoPor === 'Você';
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
                          <span className={clsx(DesignTokens.text.secondary, "font-medium")}>{task.projetoNome}</span>
                          {task.moduloNome && (
                            <>
                              <span className={DesignTokens.text.muted}>·</span>
                              <span className={DesignTokens.text.secondary}>Módulo: {task.moduloNome}</span>
                            </>
                          )}
                          {task.projetoPaiNome && (
                            <>
                              <span className={DesignTokens.text.muted}>·</span>
                              <span className={DesignTokens.text.secondary}>Projeto pai: {task.projetoPaiNome}</span>
                            </>
                          )}
                        </p>
                        <p className={clsx("flex items-center", DesignTokens.spacing.gapSmall, "flex-wrap")}>
                          <span className={DesignTokens.text.secondary}>Responsável: {task.responsavel}</span>
                          {tab === 'delegadas-para' && task.delegadoPor && (
                            <>
                              <span className={DesignTokens.text.muted}>·</span>
                              <span className={clsx(DesignTokens.text.secondary, "font-medium")}>Delegado por: {task.delegadoPor}</span>
                            </>
                          )}
                        </p>
                        {(task.dataInicio || task.dataFim) && (
                          <p className={clsx("flex items-center", DesignTokens.spacing.gapSmall, DesignTokens.text.tertiary)}>
                            {task.dataInicio && (
                              <>
                                <Calendar className="w-3 h-3" />
                                <span>Início: {new Date(task.dataInicio + 'T12:00:00').toLocaleDateString('pt-BR')}</span>
                              </>
                            )}
                            {task.dataFim && (
                              <>
                                {task.dataInicio && <span className={DesignTokens.text.muted}>·</span>}
                                <span>Fim: {new Date(task.dataFim + 'T12:00:00').toLocaleDateString('pt-BR')}</span>
                              </>
                            )}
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
                          {new Date(task.prazo + 'T12:00:00').toLocaleDateString('pt-BR')}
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
                      <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Data Final</label>
                      <input
                        type="date"
                        value={editForm.dataFim || ''}
                        onChange={(e) => setEditForm({ ...editForm, dataFim: e.target.value })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                      />
                    </div>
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
                  {(() => {
                    const selectedProjeto = MOCK_PROJETOS.find((p) => p.id === editForm.projetoPaiId);
                    const modulosDisponiveis = selectedProjeto?.modulos || [];
                    return (
                      <>
                        <div>
                          <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>
                            Projeto Pai *
                          </label>
                          <SearchableDropdown
                            options={MOCK_PROJETOS.map((p) => ({ id: p.id, nome: p.nome }))}
                            value={editForm.projetoPaiId || null}
                            onChange={(value) => {
                              setEditForm({ 
                                ...editForm, 
                                projetoPaiId: value || undefined,
                                moduloId: undefined, // Limpar módulo quando mudar projeto
                              });
                            }}
                            placeholder="Selecione o projeto pai"
                            required
                          />
                        </div>
                        <div>
                          <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>
                            Módulo (opcional)
                          </label>
                          <SearchableDropdown
                            options={modulosDisponiveis.map((m) => ({ id: m.id, nome: m.nome }))}
                            value={editForm.moduloId || null}
                            onChange={(value) => {
                              setEditForm({ 
                                ...editForm, 
                                moduloId: value || undefined,
                              });
                            }}
                            placeholder={editForm.projetoPaiId ? "Selecione o módulo" : "Selecione primeiro o projeto pai"}
                            disabled={!editForm.projetoPaiId}
                          />
                        </div>
                      </>
                    );
                  })()}
                  <div className={DesignTokens.modal.footer}>
                    <button
                      onClick={handleCancelEdit}
                      className={DesignTokens.button.secondary}
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleSaveEdit}
                      disabled={!editForm.titulo || !editForm.projetoPaiId}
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
                              ? new Date(selectedTask.prazo + 'T12:00:00').toLocaleDateString('pt-BR')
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
                          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>{selectedTask.responsavel}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Datas */}
                  {(selectedTask.dataInicio || selectedTask.dataFim) && (
                    <div className="grid grid-cols-2 gap-4">
                      {selectedTask.dataInicio && (
                        <div className={clsx("flex items-center", DesignTokens.spacing.gapSmall)}>
                          <div className={clsx("p-2", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)}>
                            <Calendar className={clsx("h-5 w-5", DesignTokens.text.tertiary)} />
                          </div>
                          <div>
                            <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Data de Início</p>
                            <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>
                              {new Date(selectedTask.dataInicio + 'T12:00:00').toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                        </div>
                      )}
                      {selectedTask.dataFim && (
                        <div className={clsx("flex items-center", DesignTokens.spacing.gapSmall)}>
                          <div className={clsx("p-2", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)}>
                            <Calendar className={clsx("h-5 w-5", DesignTokens.text.tertiary)} />
                          </div>
                          <div>
                            <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Data Final</p>
                            <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>
                              {new Date(selectedTask.dataFim + 'T12:00:00').toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                        </div>
                      )}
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
                        <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>{selectedTask.projetoNome}</p>
                      </div>
                    </div>
                    {selectedTask.moduloNome && (
                      <div className="flex items-center gap-3">
                        <div className={clsx("p-2", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)}>
                          <FolderKanban className={clsx("h-5 w-5", DesignTokens.text.tertiary)} />
                        </div>
                        <div>
                          <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Módulo</p>
                          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>{selectedTask.moduloNome}</p>
                        </div>
                      </div>
                    )}
                    {selectedTask.projetoPaiNome && (
                      <div className="flex items-center gap-3">
                        <div className={clsx("p-2", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)}>
                          <FolderKanban className={clsx("h-5 w-5", DesignTokens.text.tertiary)} />
                        </div>
                        <div>
                          <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Projeto Pai</p>
                          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>{selectedTask.projetoPaiNome}</p>
                        </div>
                      </div>
                    )}
                    {selectedTask.delegadoPor && (
                      <div className="flex items-center gap-3">
                        <div className={clsx("p-2", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)}>
                          <UserPlus className={clsx("h-5 w-5", DesignTokens.text.tertiary)} />
                        </div>
                        <div>
                          <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary)}>Delegado por</p>
                          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-semibold")}>{selectedTask.delegadoPor}</p>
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
                        Criada em {new Date(selectedTask.criadoEm + 'T12:00:00').toLocaleDateString('pt-BR')} por {selectedTask.criadoPor}
                      </p>
                    </div>
                  )}

                  {/* Botões de ação - Agrupados */}
                  <div className="pt-4 border-t border-zinc-200">
                    <div className={clsx("flex flex-nowrap items-center justify-center overflow-x-auto", DesignTokens.spacing.gapSmall)}>
                      {(selectedTask.responsavel === 'Você' || selectedTask.criadoPor === 'Você') && (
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
                      <button
                        onClick={() => setShowAddNoteModal(true)}
                        className={clsx(DesignTokens.button.secondary, "whitespace-nowrap flex-shrink-0")}
                      >
                        <MessageSquare className="h-4 w-4" />
                        Adicionar Nota
                      </button>
                      <label className={clsx(DesignTokens.button.secondary, "cursor-pointer whitespace-nowrap flex-shrink-0")}>
                        <Paperclip className="h-4 w-4" />
                        Anexar Arquivo
                        <input
                          ref={(el) => setFileInputRef(el)}
                          type="file"
                          onChange={handleFileUpload}
                          className="hidden"
                          multiple={false}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Seção de Notas e Arquivos */}
                  <div className={clsx("pt-6", DesignTokens.border.default, "border-t", DesignTokens.spacing.section)}>

                    {/* Notas */}
                    <div>
                      <h3 className={clsx(DesignTokens.typography.sectionTitle, "mb-3 flex items-center", DesignTokens.spacing.gapSmall)}>
                        <MessageSquare className="h-4 w-4" />
                        Notas ({selectedTask.notas?.length || 0})
                      </h3>
                      {selectedTask.notas && selectedTask.notas.length > 0 ? (
                        <div className={DesignTokens.spacing.section}>
                          {selectedTask.notas.map((note) => {
                            const relevanciaConfig = RELEVANCIA_CONFIG[note.relevancia];
                            return (
                              <div
                                key={note.id}
                                className={clsx(
                                  DesignTokens.border.radius, 'border-2 p-4', DesignTokens.animation.transition,
                                  relevanciaConfig.border,
                                  relevanciaConfig.bg
                                )}
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <div className={clsx("flex items-center", DesignTokens.spacing.gapSmall)}>
                                    <span className={clsx(
                                      'px-2 py-0.5', DesignTokens.border.radiusSmall, DesignTokens.typography.bodySmall, "font-semibold border",
                                      relevanciaConfig.color,
                                      relevanciaConfig.bg,
                                      relevanciaConfig.border
                                    )}>
                                      Relevância: {relevanciaConfig.label}
                                    </span>
                                  </div>
                                  <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>
                                    {new Date(note.createdAt).toLocaleDateString('pt-BR', {
                                      day: '2-digit',
                                      month: '2-digit',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </div>
                                <p className={clsx(DesignTokens.typography.body, DesignTokens.text.secondary, "leading-relaxed mb-2")}>{note.content}</p>
                                <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>Por: {note.author}</p>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className={clsx(DesignTokens.border.radius, DesignTokens.border.strong, "border-dashed", DesignTokens.border.default, "p-6 text-center")}>
                          <MessageSquare className={clsx("h-8 w-8 mx-auto mb-2", DesignTokens.text.muted)} />
                          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.tertiary)}>Nenhuma nota adicionada ainda</p>
                        </div>
                      )}
                    </div>

                    {/* Arquivos */}
                    <div>
                      <h3 className={clsx(DesignTokens.typography.sectionTitle, "mb-3 flex items-center", DesignTokens.spacing.gapSmall)}>
                        <Paperclip className="h-4 w-4" />
                        Arquivos Anexados ({selectedTask.arquivos?.length || 0})
                      </h3>
                      {selectedTask.arquivos && selectedTask.arquivos.length > 0 ? (
                        <div className={DesignTokens.spacing.gapSmall}>
                          {selectedTask.arquivos.map((file) => (
                            <div
                              key={file.id}
                              className={clsx("flex items-center justify-between p-3", DesignTokens.border.radius, DesignTokens.border.default, DesignTokens.bg.primary, "hover:bg-zinc-50", DesignTokens.animation.transition)}
                            >
                              <div className={clsx("flex items-center flex-1 min-w-0", DesignTokens.spacing.gapSmall)}>
                                <div className={clsx("p-2", DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary)}>
                                  <FileText className={clsx("h-4 w-4", DesignTokens.text.secondary)} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, "font-medium truncate")}>{file.name}</p>
                                  <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>
                                    {file.size} • {new Date(file.uploadedAt).toLocaleDateString('pt-BR')} • Por: {file.uploadedBy}
                                  </p>
                                </div>
                              </div>
                              <div className={clsx("flex items-center flex-shrink-0", DesignTokens.spacing.gapSmall)}>
                                {file.url && (
                                  <a
                                    href={file.url}
                                    download={file.name}
                                    className={clsx(DesignTokens.button.icon, DesignTokens.border.radiusSmall)}
                                    title="Download"
                                  >
                                    <Download className="h-4 w-4" />
                                  </a>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className={clsx(DesignTokens.border.radius, DesignTokens.border.strong, "border-dashed", DesignTokens.border.default, "p-6 text-center")}>
                          <Paperclip className={clsx("h-8 w-8 mx-auto mb-2", DesignTokens.text.muted)} />
                          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.tertiary)}>Nenhum arquivo anexado ainda</p>
                        </div>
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
                  {MOCK_PROJETOS.map((projeto) => (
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

      {/* Modal de Adicionar Nota */}
      {showAddNoteModal && selectedTask && (
        <div 
          className={DesignTokens.modal.overlay}
          onClick={() => {
            setShowAddNoteModal(false);
            setNewNoteContent('');
            setNewNoteRelevancia('');
          }}
        >
          <div 
            className={clsx(DesignTokens.modal.container, "max-w-lg")}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={clsx("flex items-center justify-between", DesignTokens.modal.header)}>
              <h2 className={DesignTokens.typography.modalTitle}>Adicionar Nota</h2>
              <button
                onClick={() => {
                  setShowAddNoteModal(false);
                  setNewNoteContent('');
                  setNewNoteRelevancia('');
                }}
                className={DesignTokens.button.icon}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className={clsx(DesignTokens.modal.body, "space-y-4")}>
              <div>
                <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>
                  Conteúdo da Nota *
                </label>
                <textarea
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                  placeholder="Digite sua nota..."
                  className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "resize-none focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                  rows={5}
                />
              </div>
              <div>
                <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>
                  Relevância *
                </label>
                <select
                  value={newNoteRelevancia}
                  onChange={(e) => setNewNoteRelevancia(e.target.value as Relevancia | '')}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                  required
                >
                  <option value="">Selecione...</option>
                  <option value="ALTA">Alta</option>
                  <option value="MEDIA">Média</option>
                  <option value="BAIXA">Baixa</option>
                </select>
              </div>
              <div className={DesignTokens.modal.footer}>
                <button
                  onClick={() => {
                    setShowAddNoteModal(false);
                    setNewNoteContent('');
                    setNewNoteRelevancia('');
                  }}
                  className={DesignTokens.button.secondary}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleAddNote}
                  disabled={!newNoteContent.trim() || !newNoteRelevancia}
                  className={clsx(DesignTokens.button.primary, "disabled:opacity-50 disabled:cursor-not-allowed")}
                >
                  Adicionar Nota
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

// Componente Modal de Nova Tarefa
interface NewTaskModalProps {
  onClose: () => void;
  onSave: (task: Partial<MockTask>) => void;
}

const NewTaskModal: React.FC<NewTaskModalProps> = ({ onClose, onSave }) => {
  const [form, setForm] = useState<Partial<MockTask>>({
    titulo: '',
    descricao: '',
    status: 'NAO_INICIADA',
    prioridade: 'MEDIA',
    prazo: null,
    dataInicio: null,
    dataFim: null,
    projetoNome: '',
    moduloNome: '',
    projetoPaiId: '',
    projetoPaiNome: '',
    responsavel: 'Você',
  });

  const selectedProjeto = MOCK_PROJETOS.find((p) => p.id === form.projetoPaiId);
  const modulosDisponiveis = selectedProjeto?.modulos || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titulo || !form.projetoPaiId) return;
    
    const projetoSelecionado = MOCK_PROJETOS.find((p) => p.id === form.projetoPaiId);
    const moduloSelecionado = modulosDisponiveis.find((m) => m.id === form.moduloId);
    
    onSave({
      ...form,
      projetoPaiNome: projetoSelecionado?.nome || '',
      moduloNome: moduloSelecionado?.nome || null,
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
              <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Data Final</label>
              <input
                type="date"
                value={form.dataFim || ''}
                onChange={(e) => setForm({ ...form, dataFim: e.target.value || null })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
              />
            </div>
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
          <div>
            <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>
              Projeto Pai *
            </label>
            <SearchableDropdown
              options={MOCK_PROJETOS.map((p) => ({ id: p.id, nome: p.nome }))}
              value={form.projetoPaiId || null}
              onChange={(value) => {
                setForm({ 
                  ...form, 
                  projetoPaiId: value || undefined,
                  moduloId: undefined, // Limpar módulo quando mudar projeto
                  moduloNome: undefined,
                });
              }}
              placeholder="Selecione o projeto pai"
              required
            />
          </div>
          <div>
            <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>
              Módulo (opcional)
            </label>
            <SearchableDropdown
              options={modulosDisponiveis.map((m) => ({ id: m.id, nome: m.nome }))}
              value={form.moduloId || null}
              onChange={(value) => {
                setForm({ 
                  ...form, 
                  moduloId: value || undefined,
                });
              }}
              placeholder={form.projetoPaiId ? "Selecione o módulo" : "Selecione primeiro o projeto pai"}
              disabled={!form.projetoPaiId}
            />
          </div>
          {(!form.projetoPaiId || !form.moduloId) && (
            <div>
              <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Projeto</label>
              <input
                type="text"
                value={form.projetoNome || ''}
                onChange={(e) => setForm({ ...form, projetoNome: e.target.value })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
                placeholder="Nome do projeto"
              />
            </div>
          )}
          <div>
            <label className={clsx(DesignTokens.typography.label, "mb-1 block")}>Responsável</label>
            <select
              value={form.responsavel || 'Você'}
              onChange={(e) => setForm({ ...form, responsavel: e.target.value })}
                        className={clsx("w-full", DesignTokens.border.radius, DesignTokens.border.default, "px-3 py-2", DesignTokens.typography.bodySmall, "focus:outline-none focus:ring-2 focus:ring-zinc-400")}
            >
              {MOCK_RESPONSAVEIS.map((r) => (
                <option key={r.id} value={r.name}>{r.name}</option>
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
              disabled={!form.titulo || !form.projetoPaiId}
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
