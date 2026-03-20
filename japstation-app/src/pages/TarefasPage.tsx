import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckSquare, ListTodo, LayoutGrid, AlertTriangle, Calendar, FolderKanban, X, Flag, Users, Tag, UserPlus, Send, Edit, Plus, CheckCircle2, MoreHorizontal, Search, ChevronDown, MessageSquare, Paperclip, FileText, Download, Upload, Filter } from 'lucide-react';
import clsx from 'clsx';
import { Avatar } from '@/components/ui/Avatar';

const TABS = [
  { id: 'minhas', label: 'Minhas tarefas', icon: CheckSquare },
  { id: 'criadas', label: 'Criadas por mim', icon: UserPlus },
  { id: 'vencidas', label: 'Prazos vencidos', icon: AlertTriangle },
  { id: 'delegadas-para', label: 'Delegadas para mim', icon: Send },
  { id: 'delegadas-por', label: 'Delegadas por mim', icon: ListTodo },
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
  NAO_INICIADA: { label: 'Não Iniciada', color: 'text-zinc-600', bg: 'bg-zinc-100' },
  EM_ANDAMENTO: { label: 'Em Andamento', color: 'text-blue-600', bg: 'bg-blue-100' },
  EM_REVISAO: { label: 'Em Revisão', color: 'text-amber-600', bg: 'bg-amber-100' },
  BLOQUEADA: { label: 'Bloqueada', color: 'text-red-600', bg: 'bg-red-100' },
  CONCLUIDA: { label: 'Concluída', color: 'text-emerald-600', bg: 'bg-emerald-100' },
  CANCELADA: { label: 'Cancelada', color: 'text-zinc-500', bg: 'bg-zinc-100' },
};

const PRIORITY_CONFIG: Record<string, { label: string; color: string }> = {
  BAIXA: { label: 'Baixa', color: 'text-zinc-600' },
  MEDIA: { label: 'Média', color: 'text-amber-600' },
  ALTA: { label: 'Alta', color: 'text-red-600' },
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
  
  useEffect(() => {
    const v = searchParams.get('view') as TabId | null;
    if (v && TABS.some((t) => t.id === v)) setTab(v);
  }, [searchParams]);

  useEffect(() => {
    setTasks(getMockTasks());
  }, []);

  const hoje = iso(NOW);
  
  // Filtros por categoria
  const minhas = useMemo(() => tasks.filter((t) => t.responsavel === 'Você'), [tasks]);
  const criadas = useMemo(() => tasks.filter((t) => t.criadoPor === 'Você'), [tasks]);
  const vencidas = useMemo(() => tasks.filter((t) => t.prazo && t.prazo < hoje && t.status !== 'CONCLUIDA'), [tasks, hoje]);
  const delegadasPara = useMemo(() => tasks.filter((t) => t.responsavel === 'Você' && t.criadoPor !== 'Você'), [tasks]);
  const delegadasPor = useMemo(() => tasks.filter((t) => t.responsavel !== 'Você' && t.criadoPor === 'Você'), [tasks]);

  const setTabAndUrl = (id: TabId) => {
    setTab(id);
    if (id === 'minhas') setSearchParams({});
    else setSearchParams({ view: id });
  };

  const getListToShow = () => {
    switch (tab) {
      case 'minhas': return minhas;
      case 'criadas': return criadas;
      case 'vencidas': return vencidas;
      case 'delegadas-para': return delegadasPara;
      case 'delegadas-por': return delegadasPor;
      default: return [];
    }
  };

  const getListLabel = () => {
    switch (tab) {
      case 'minhas': return 'Minhas tarefas';
      case 'criadas': return 'Criadas por mim';
      case 'vencidas': return 'Prazos vencidos';
      case 'delegadas-para': return 'Delegadas para mim';
      case 'delegadas-por': return 'Delegadas por mim';
      default: return 'Tarefas';
    }
  };

  const baseList = getListToShow();
  
  // Aplicar filtros adicionais
  const listToShow = useMemo(() => {
    let filtered = [...baseList];
    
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
  }, [baseList, filters]);
  
  const listLabel = getListLabel();
  
  const hasActiveFilters = filters.status || filters.prioridade || filters.projetoId || 
    filters.dataInicio || filters.dataFim || filters.prazoInicio || filters.prazoFim;
  
  const handleClearFilters = () => {
    setFilters({});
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

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="bg-white rounded-2xl shadow-xl border border-zinc-200 p-6 transition-all duration-200">
        <div className="flex flex-nowrap items-center justify-center gap-2 border-b border-zinc-300 pb-4 mb-6 overflow-x-auto">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={(e) => { e.preventDefault(); setTabAndUrl(t.id); }}
                className={clsx(
                  'inline-flex items-center gap-2 min-w-0 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 border shadow-sm',
                  tab === t.id
                    ? 'bg-zinc-900 text-white border-zinc-800 shadow-md scale-[1.02]'
                    : 'bg-zinc-100 text-zinc-700 border-zinc-300 hover:bg-zinc-200 hover:border-zinc-400 hover:shadow-md'
                )}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{t.label}</span>
                {t.id === 'vencidas' && vencidas.length > 0 && (
                  <span className="ml-1 min-w-[20px] h-5 px-1.5 rounded-full bg-red-100 text-red-800 text-xs font-semibold flex items-center justify-center">
                    {vencidas.length}
                  </span>
                )}
              </button>
            );
          })}
          <button
            onClick={() => setShowNewTaskModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors shadow-sm flex-shrink-0"
          >
            <Plus className="h-4 w-4" />
            Nova tarefa
          </button>
        </div>

        <div className="min-h-[280px]">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-zinc-800">{listLabel} ({listToShow.length})</p>
            <div className="flex items-center gap-2">
              {hasActiveFilters && (
                <button
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 hover:bg-zinc-100 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                  Limpar filtros
                </button>
              )}
              <button
                onClick={() => setShowFilterModal(true)}
                className={clsx(
                  'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                  hasActiveFilters
                    ? 'bg-zinc-900 text-white hover:bg-zinc-800'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 border border-zinc-300'
                )}
              >
                <Filter className="h-4 w-4" />
                Filtros
                {hasActiveFilters && (
                  <span className="ml-1 min-w-[18px] h-4 px-1 rounded-full bg-white text-zinc-900 text-xs font-semibold flex items-center justify-center">
                    {[filters.status, filters.prioridade, filters.projetoId, filters.dataInicio, filters.dataFim, filters.prazoInicio, filters.prazoFim].filter(Boolean).length}
                  </span>
                )}
              </button>
            </div>
          </div>
          {listToShow.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-zinc-300 flex items-center justify-center bg-zinc-50 min-h-[240px] transition-all duration-200">
              <div className="text-center text-zinc-500">
                <CheckSquare className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p className="text-sm font-medium text-zinc-600">Nenhuma tarefa nesta visualização.</p>
              </div>
            </div>
          ) : (
            <ul className="space-y-3">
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
                      return 'border-zinc-300 bg-white hover:bg-zinc-50 hover:border-zinc-400';
                  }
                };

                return (
                  <li
                    key={task.id}
                    className={clsx(
                      'flex flex-wrap items-center gap-4 rounded-xl border-2 p-4 transition-all duration-200 hover:shadow-md',
                      getPriorityCardStyles()
                    )}
                  >
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (task.status !== 'CONCLUIDA') {
                          handleMarkComplete(task.id);
                        }
                      }}
                      className={clsx(
                        'w-5 h-5 flex-shrink-0 transition-colors duration-200 rounded border-2 flex items-center justify-center',
                        task.status === 'CONCLUIDA' 
                          ? 'text-emerald-600 border-emerald-600 bg-emerald-50' 
                          : 'text-zinc-400 border-zinc-300 hover:border-zinc-500'
                      )}
                    >
                      {task.status === 'CONCLUIDA' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </button>
                    <div 
                      className="min-w-0 flex-1 cursor-pointer"
                      onClick={() => setSelectedTask(task)}
                    >
                      <p className="font-semibold text-zinc-900 truncate mb-1">{task.titulo}</p>
                      <div className="text-xs text-zinc-600 space-y-0.5">
                        <p className="flex items-center gap-2 flex-wrap">
                          <FolderKanban className="w-3.5 h-3.5 text-zinc-500" />
                          <span className="text-zinc-700 font-medium">{task.projetoNome}</span>
                          {task.moduloNome && (
                            <>
                              <span className="text-zinc-400">·</span>
                              <span className="text-zinc-600">Módulo: {task.moduloNome}</span>
                            </>
                          )}
                          {task.projetoPaiNome && (
                            <>
                              <span className="text-zinc-400">·</span>
                              <span className="text-zinc-600">Projeto pai: {task.projetoPaiNome}</span>
                            </>
                          )}
                        </p>
                        <p className="flex items-center gap-2 flex-wrap">
                          <span className="text-zinc-600">Responsável: {task.responsavel}</span>
                          {tab === 'delegadas-para' && task.delegadoPor && (
                            <>
                              <span className="text-zinc-400">·</span>
                              <span className="text-zinc-700 font-medium">Delegado por: {task.delegadoPor}</span>
                            </>
                          )}
                        </p>
                        {(task.dataInicio || task.dataFim) && (
                          <p className="flex items-center gap-2 text-zinc-500">
                            {task.dataInicio && (
                              <>
                                <Calendar className="w-3 h-3" />
                                <span>Início: {new Date(task.dataInicio + 'T12:00:00').toLocaleDateString('pt-BR')}</span>
                              </>
                            )}
                            {task.dataFim && (
                              <>
                                {task.dataInicio && <span className="text-zinc-400">·</span>}
                                <span>Fim: {new Date(task.dataFim + 'T12:00:00').toLocaleDateString('pt-BR')}</span>
                              </>
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      {task.prazo && (
                        <span className={clsx(
                          'inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-lg transition-colors',
                          estaVencida 
                            ? 'text-red-800 bg-red-100' 
                            : 'text-zinc-700 bg-zinc-100'
                        )}>
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(task.prazo + 'T12:00:00').toLocaleDateString('pt-BR')}
                        </span>
                      )}
                      <span className={clsx(
                        'px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors',
                        task.prioridade === 'ALTA' && 'bg-red-100 text-red-800 border border-red-200',
                        task.prioridade === 'MEDIA' && 'bg-amber-100 text-amber-800 border border-amber-200',
                        task.prioridade === 'BAIXA' && 'bg-zinc-100 text-zinc-700 border border-zinc-300'
                      )}>
                        {task.prioridade}
                      </span>
                      <span className="text-xs font-medium text-zinc-600 px-2.5 py-1 rounded-lg bg-zinc-100 border border-zinc-300 capitalize">
                        {task.status.replace('_', ' ').toLowerCase()}
                      </span>
                      {podeEditar && (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEdit(task);
                            }}
                            className="p-1.5 rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
                            title="Editar tarefa"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          {task.status !== 'CONCLUIDA' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMarkComplete(task.id);
                              }}
                              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                              title="Concluir"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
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
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedTask(null)}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-zinc-200">
              <h2 className="text-xl font-bold text-zinc-900">{selectedTask.titulo}</h2>
              <button
                onClick={() => setSelectedTask(null)}
                className="p-2 rounded-xl hover:bg-zinc-100 text-zinc-500 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {editMode ? (
                <>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 mb-1 block">Título *</label>
                    <input
                      type="text"
                      value={editForm.titulo || ''}
                      onChange={(e) => setEditForm({ ...editForm, titulo: e.target.value })}
                      className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 mb-1 block">Descrição</label>
                    <textarea
                      value={editForm.descricao || ''}
                      onChange={(e) => setEditForm({ ...editForm, descricao: e.target.value })}
                      className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-zinc-400"
                      rows={4}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-zinc-700 mb-1 block">Status</label>
                      <select
                        value={editForm.status || ''}
                        onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                      >
                        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                          <option key={key} value={key}>{cfg.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-zinc-700 mb-1 block">Prioridade</label>
                      <select
                        value={editForm.prioridade || ''}
                        onChange={(e) => setEditForm({ ...editForm, prioridade: e.target.value as 'BAIXA' | 'MEDIA' | 'ALTA' })}
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                      >
                        {Object.entries(PRIORITY_CONFIG).map(([key, cfg]) => (
                          <option key={key} value={key}>{cfg.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-zinc-700 mb-1 block">Data de Início</label>
                      <input
                        type="date"
                        value={editForm.dataInicio || ''}
                        onChange={(e) => setEditForm({ ...editForm, dataInicio: e.target.value })}
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-zinc-700 mb-1 block">Data Final</label>
                      <input
                        type="date"
                        value={editForm.dataFim || ''}
                        onChange={(e) => setEditForm({ ...editForm, dataFim: e.target.value })}
                        className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 mb-1 block">Prazo</label>
                    <input
                      type="date"
                      value={editForm.prazo || ''}
                      onChange={(e) => setEditForm({ ...editForm, prazo: e.target.value })}
                      className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                    />
                  </div>
                  {(() => {
                    const selectedProjeto = MOCK_PROJETOS.find((p) => p.id === editForm.projetoPaiId);
                    const modulosDisponiveis = selectedProjeto?.modulos || [];
                    return (
                      <>
                        <div>
                          <label className="text-xs font-semibold text-zinc-700 mb-1 block">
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
                          <label className="text-xs font-semibold text-zinc-700 mb-1 block">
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
                  <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200">
                    <button
                      onClick={handleCancelEdit}
                      className="px-4 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleSaveEdit}
                      disabled={!editForm.titulo || !editForm.projetoPaiId}
                      className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Salvar
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Descrição */}
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-700 mb-2">Descrição</h3>
                    {selectedTask.descricao ? (
                      <p className="text-sm text-zinc-600 leading-relaxed">{selectedTask.descricao}</p>
                    ) : (
                      <p className="text-sm text-zinc-400 italic">Sem descrição</p>
                    )}
                  </div>

                  {/* Informações principais */}
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className={clsx('p-2 rounded-lg', STATUS_CONFIG[selectedTask.status]?.bg || 'bg-zinc-100')}>
                          <CheckSquare className={clsx('h-5 w-5', STATUS_CONFIG[selectedTask.status]?.color || 'text-zinc-600')} />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-zinc-500">Status</p>
                          <p className="text-sm font-semibold text-zinc-900">
                            {STATUS_CONFIG[selectedTask.status]?.label || selectedTask.status.replace('_', ' ')}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-zinc-100">
                          <Flag className={clsx('h-5 w-5', PRIORITY_CONFIG[selectedTask.prioridade]?.color || 'text-zinc-600')} />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-zinc-500">Prioridade</p>
                          <p className="text-sm font-semibold text-zinc-900">
                            {PRIORITY_CONFIG[selectedTask.prioridade]?.label || selectedTask.prioridade}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-zinc-100">
                          <Calendar className="h-5 w-5 text-zinc-500" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-zinc-500">Prazo</p>
                          <p className="text-sm font-semibold text-zinc-900">
                            {selectedTask.prazo 
                              ? new Date(selectedTask.prazo + 'T12:00:00').toLocaleDateString('pt-BR')
                              : '—'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-zinc-100">
                          <Users className="h-5 w-5 text-zinc-500" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-zinc-500">Responsável</p>
                          <p className="text-sm font-semibold text-zinc-900">{selectedTask.responsavel}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Datas */}
                  {(selectedTask.dataInicio || selectedTask.dataFim) && (
                    <div className="grid grid-cols-2 gap-4">
                      {selectedTask.dataInicio && (
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-zinc-100">
                            <Calendar className="h-5 w-5 text-zinc-500" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-zinc-500">Data de Início</p>
                            <p className="text-sm font-semibold text-zinc-900">
                              {new Date(selectedTask.dataInicio + 'T12:00:00').toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                        </div>
                      )}
                      {selectedTask.dataFim && (
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-zinc-100">
                            <Calendar className="h-5 w-5 text-zinc-500" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-zinc-500">Data Final</p>
                            <p className="text-sm font-semibold text-zinc-900">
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
                      <div className="p-2 rounded-lg bg-zinc-100">
                        <FolderKanban className="h-5 w-5 text-zinc-500" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-zinc-500">Projeto</p>
                        <p className="text-sm font-semibold text-zinc-900">{selectedTask.projetoNome}</p>
                      </div>
                    </div>
                    {selectedTask.moduloNome && (
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-zinc-100">
                          <FolderKanban className="h-5 w-5 text-zinc-500" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-zinc-500">Módulo</p>
                          <p className="text-sm font-semibold text-zinc-900">{selectedTask.moduloNome}</p>
                        </div>
                      </div>
                    )}
                    {selectedTask.projetoPaiNome && (
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-zinc-100">
                          <FolderKanban className="h-5 w-5 text-zinc-500" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-zinc-500">Projeto Pai</p>
                          <p className="text-sm font-semibold text-zinc-900">{selectedTask.projetoPaiNome}</p>
                        </div>
                      </div>
                    )}
                    {selectedTask.delegadoPor && (
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-zinc-100">
                          <UserPlus className="h-5 w-5 text-zinc-500" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-zinc-500">Delegado por</p>
                          <p className="text-sm font-semibold text-zinc-900">{selectedTask.delegadoPor}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Tags */}
                  {selectedTask.tags && selectedTask.tags.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-zinc-500 mb-2">Tags</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedTask.tags.map((tag) => (
                          <span 
                            key={tag} 
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-100 text-zinc-700 rounded-lg text-xs font-medium border border-zinc-300"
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
                    <div className="pt-4 border-t border-zinc-200">
                      <p className="text-xs text-zinc-500">
                        Criada em {new Date(selectedTask.criadoEm + 'T12:00:00').toLocaleDateString('pt-BR')} por {selectedTask.criadoPor}
                      </p>
                    </div>
                  )}

                  {/* Botões de ação - Agrupados */}
                  <div className="pt-4 border-t border-zinc-200">
                    <div className="flex flex-nowrap items-center justify-center gap-3 overflow-x-auto">
                      {(selectedTask.responsavel === 'Você' || selectedTask.criadoPor === 'Você') && (
                        <>
                          <button
                            onClick={() => handleEdit(selectedTask)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors whitespace-nowrap flex-shrink-0"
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
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors whitespace-nowrap flex-shrink-0"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              Concluir
                            </button>
                          )}
                        </>
                      )}
                      <button
                        onClick={() => setShowAddNoteModal(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors whitespace-nowrap flex-shrink-0"
                      >
                        <MessageSquare className="h-4 w-4" />
                        Adicionar Nota
                      </button>
                      <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap flex-shrink-0">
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
                  <div className="pt-6 border-t border-zinc-200 space-y-6">

                    {/* Notas */}
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-700 mb-3 flex items-center gap-2">
                        <MessageSquare className="h-4 w-4" />
                        Notas ({selectedTask.notas?.length || 0})
                      </h3>
                      {selectedTask.notas && selectedTask.notas.length > 0 ? (
                        <div className="space-y-3">
                          {selectedTask.notas.map((note) => {
                            const relevanciaConfig = RELEVANCIA_CONFIG[note.relevancia];
                            return (
                              <div
                                key={note.id}
                                className={clsx(
                                  'rounded-xl border-2 p-4 transition-all',
                                  relevanciaConfig.border,
                                  relevanciaConfig.bg
                                )}
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <span className={clsx(
                                      'px-2 py-0.5 rounded-lg text-xs font-semibold border',
                                      relevanciaConfig.color,
                                      relevanciaConfig.bg,
                                      relevanciaConfig.border
                                    )}>
                                      Relevância: {relevanciaConfig.label}
                                    </span>
                                  </div>
                                  <span className="text-xs text-zinc-500">
                                    {new Date(note.createdAt).toLocaleDateString('pt-BR', {
                                      day: '2-digit',
                                      month: '2-digit',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </div>
                                <p className="text-sm text-zinc-700 leading-relaxed mb-2">{note.content}</p>
                                <p className="text-xs text-zinc-500">Por: {note.author}</p>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-xl border-2 border-dashed border-zinc-300 p-6 text-center">
                          <MessageSquare className="h-8 w-8 mx-auto mb-2 text-zinc-400" />
                          <p className="text-sm text-zinc-500">Nenhuma nota adicionada ainda</p>
                        </div>
                      )}
                    </div>

                    {/* Arquivos */}
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-700 mb-3 flex items-center gap-2">
                        <Paperclip className="h-4 w-4" />
                        Arquivos Anexados ({selectedTask.arquivos?.length || 0})
                      </h3>
                      {selectedTask.arquivos && selectedTask.arquivos.length > 0 ? (
                        <div className="space-y-2">
                          {selectedTask.arquivos.map((file) => (
                            <div
                              key={file.id}
                              className="flex items-center justify-between p-3 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 transition-colors"
                            >
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                <div className="p-2 rounded-lg bg-zinc-100">
                                  <FileText className="h-4 w-4 text-zinc-600" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-medium text-zinc-900 truncate">{file.name}</p>
                                  <p className="text-xs text-zinc-500">
                                    {file.size} • {new Date(file.uploadedAt).toLocaleDateString('pt-BR')} • Por: {file.uploadedBy}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                {file.url && (
                                  <a
                                    href={file.url}
                                    download={file.name}
                                    className="p-2 rounded-lg hover:bg-zinc-100 text-zinc-600 transition-colors"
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
                        <div className="rounded-xl border-2 border-dashed border-zinc-300 p-6 text-center">
                          <Paperclip className="h-8 w-8 mx-auto mb-2 text-zinc-400" />
                          <p className="text-sm text-zinc-500">Nenhum arquivo anexado ainda</p>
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
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowFilterModal(false)}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowFilterModal(false)}
              className="absolute top-1 right-4 p-2 rounded-xl hover:bg-zinc-100 text-zinc-500 transition-colors z-10"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-zinc-700 mb-1 block">Status</label>
                <select
                  value={filters.status || ''}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                >
                  <option value="">Todos</option>
                  {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                    <option key={key} value={key}>{cfg.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-700 mb-1 block">Prioridade</label>
                <select
                  value={filters.prioridade || ''}
                  onChange={(e) => setFilters({ ...filters, prioridade: e.target.value || undefined })}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                >
                  <option value="">Todas</option>
                  {Object.entries(PRIORITY_CONFIG).map(([key, cfg]) => (
                    <option key={key} value={key}>{cfg.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-700 mb-1 block">Projeto</label>
                <select
                  value={filters.projetoId || ''}
                  onChange={(e) => setFilters({ ...filters, projetoId: e.target.value || undefined })}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                >
                  <option value="">Todos</option>
                  {MOCK_PROJETOS.map((projeto) => (
                    <option key={projeto.id} value={projeto.id}>{projeto.nome}</option>
                  ))}
                </select>
              </div>
              
              <div className="pt-2 border-t border-zinc-200">
                <p className="text-xs font-semibold text-zinc-700 mb-3">Período de Execução</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-zinc-600 mb-1 block">Data de Início (de)</label>
                    <input
                      type="date"
                      value={filters.dataInicio || ''}
                      onChange={(e) => setFilters({ ...filters, dataInicio: e.target.value || undefined })}
                      className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-zinc-600 mb-1 block">Data de Fim (até)</label>
                    <input
                      type="date"
                      value={filters.dataFim || ''}
                      onChange={(e) => setFilters({ ...filters, dataFim: e.target.value || undefined })}
                      className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                    />
                  </div>
                </div>
              </div>
              
              <div className="pt-2 border-t border-zinc-200">
                <p className="text-xs font-semibold text-zinc-700 mb-3">Prazo</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-zinc-600 mb-1 block">Prazo (de)</label>
                    <input
                      type="date"
                      value={filters.prazoInicio || ''}
                      onChange={(e) => setFilters({ ...filters, prazoInicio: e.target.value || undefined })}
                      className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-zinc-600 mb-1 block">Prazo (até)</label>
                    <input
                      type="date"
                      value={filters.prazoFim || ''}
                      onChange={(e) => setFilters({ ...filters, prazoFim: e.target.value || undefined })}
                      className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                    />
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200">
                <button
                  onClick={handleClearFilters}
                  className="px-4 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
                >
                  Limpar
                </button>
                <button
                  onClick={() => setShowFilterModal(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors"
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
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowAddNoteModal(false);
            setNewNoteContent('');
            setNewNoteRelevancia('');
          }}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-zinc-200">
              <h2 className="text-xl font-bold text-zinc-900">Adicionar Nota</h2>
              <button
                onClick={() => {
                  setShowAddNoteModal(false);
                  setNewNoteContent('');
                  setNewNoteRelevancia('');
                }}
                className="p-2 rounded-xl hover:bg-zinc-100 text-zinc-500 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-zinc-700 mb-1 block">
                  Conteúdo da Nota *
                </label>
                <textarea
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                  placeholder="Digite sua nota..."
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-zinc-400"
                  rows={5}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-700 mb-1 block">
                  Relevância *
                </label>
                <select
                  value={newNoteRelevancia}
                  onChange={(e) => setNewNoteRelevancia(e.target.value as Relevancia | '')}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                  required
                >
                  <option value="">Selecione...</option>
                  <option value="ALTA">Alta</option>
                  <option value="MEDIA">Média</option>
                  <option value="BAIXA">Baixa</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200">
                <button
                  onClick={() => {
                    setShowAddNoteModal(false);
                    setNewNoteContent('');
                    setNewNoteRelevancia('');
                  }}
                  className="px-4 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleAddNote}
                  disabled={!newNoteContent.trim() || !newNoteRelevancia}
                  className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
          'w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm text-left flex items-center justify-between',
          'focus:outline-none focus:ring-2 focus:ring-zinc-400',
          disabled ? 'bg-zinc-100 cursor-not-allowed' : 'bg-white hover:border-zinc-400',
          required && !value && 'border-red-300 bg-red-50'
        )}
      >
        <span className={clsx('truncate', !selectedOption && 'text-zinc-400')}>
          {selectedOption ? selectedOption.nome : placeholder}
        </span>
        <div className="flex items-center gap-1 flex-shrink-0">
          {selectedOption && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleClear();
              }}
              className="p-0.5 rounded hover:bg-zinc-100 text-zinc-400 hover:text-zinc-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown className={clsx('h-4 w-4 text-zinc-400 transition-transform', isOpen && 'rotate-180')} />
        </div>
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-zinc-300 rounded-xl shadow-lg max-h-60 overflow-hidden">
          <div className="p-2 border-b border-zinc-200">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar..."
                className="w-full pl-8 pr-3 py-1.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-400"
                autoFocus
              />
            </div>
          </div>
          <div className="overflow-y-auto max-h-48">
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-sm text-zinc-500 text-center">Nenhum resultado encontrado</div>
            ) : (
              filteredOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelect(option)}
                  className={clsx(
                    'w-full px-3 py-2 text-sm text-left hover:bg-zinc-50 transition-colors',
                    value === option.id && 'bg-zinc-100 font-medium'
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
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-200">
          <h2 className="text-xl font-bold text-zinc-900">Nova Tarefa</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-zinc-100 text-zinc-500 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-zinc-700 mb-1 block">Título *</label>
            <input
              type="text"
              value={form.titulo || ''}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
              required
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 mb-1 block">Descrição</label>
            <textarea
              value={form.descricao || ''}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-zinc-400"
              rows={4}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-zinc-700 mb-1 block">Status</label>
              <select
                value={form.status || 'NAO_INICIADA'}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
              >
                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                  <option key={key} value={key}>{cfg.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-700 mb-1 block">Prioridade</label>
              <select
                value={form.prioridade || 'MEDIA'}
                onChange={(e) => setForm({ ...form, prioridade: e.target.value as 'BAIXA' | 'MEDIA' | 'ALTA' })}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
              >
                {Object.entries(PRIORITY_CONFIG).map(([key, cfg]) => (
                  <option key={key} value={key}>{cfg.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-zinc-700 mb-1 block">Data de Início</label>
              <input
                type="date"
                value={form.dataInicio || ''}
                onChange={(e) => setForm({ ...form, dataInicio: e.target.value || null })}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-700 mb-1 block">Data Final</label>
              <input
                type="date"
                value={form.dataFim || ''}
                onChange={(e) => setForm({ ...form, dataFim: e.target.value || null })}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 mb-1 block">Prazo</label>
            <input
              type="date"
              value={form.prazo || ''}
              onChange={(e) => setForm({ ...form, prazo: e.target.value || null })}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 mb-1 block">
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
            <label className="text-xs font-semibold text-zinc-700 mb-1 block">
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
              <label className="text-xs font-semibold text-zinc-700 mb-1 block">Projeto</label>
              <input
                type="text"
                value={form.projetoNome || ''}
                onChange={(e) => setForm({ ...form, projetoNome: e.target.value })}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                placeholder="Nome do projeto"
              />
            </div>
          )}
          <div>
            <label className="text-xs font-semibold text-zinc-700 mb-1 block">Responsável</label>
            <select
              value={form.responsavel || 'Você'}
              onChange={(e) => setForm({ ...form, responsavel: e.target.value })}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
            >
              {MOCK_RESPONSAVEIS.map((r) => (
                <option key={r.id} value={r.name}>{r.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 mb-1 block">Tags (separadas por vírgula)</label>
            <input
              type="text"
              value={form.tags?.join(', ') || ''}
              onChange={(e) => setForm({ ...form, tags: e.target.value ? e.target.value.split(',').map(t => t.trim()) : [] })}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
              placeholder="Ex: frontend, urgente, bug"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!form.titulo || !form.projetoPaiId}
              className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Criar Tarefa
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
