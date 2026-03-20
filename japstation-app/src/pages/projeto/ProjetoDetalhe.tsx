import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import {
  Pencil,
  ChevronDown,
  ArrowLeft,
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
import { getMockProjectById, isMockProjectId } from '@/data/mockProjetos';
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
import { Skeleton } from '@/components/ui/Skeleton';
import { ModalNovoProjeto } from '@/components/projetos/ModalNovoProjeto';
import { ModalEditarProjeto } from '@/components/projetos/ModalEditarProjeto';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { usePageMeta } from '@/context/PageMetaContext';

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

const PROTOTIPO_STORAGE_KEY = 'jap_projetos_prototipo';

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

/** Busca um projeto salvo no localStorage (protótipo) pelo ID */
function getProjetoPrototipoById(projectId: string): JapProject | null {
  try {
    const raw = localStorage.getItem(PROTOTIPO_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(arr)) return null;
    const item = arr.find((p: Record<string, unknown>) => p.id === projectId);
    if (!item) return null;

    // Busca módulos (projetos que têm este projeto como pai)
    const modulosArr = arr.filter((p: Record<string, unknown>) => p.projetoPaiId === projectId);
    const modulos = modulosArr.map((m: Record<string, unknown>) => ({
      id: m.id as string,
      nome: (m.nome as string) || 'Módulo',
      codigoInterno: (m.codigoInterno as string) || (m.id as string),
      status: (m.status as JapProjectStatus) || 'DESENVOLVIMENTO',
      saude: (m.saude as JapProjectSaude) || 'NO_TRILHO',
      corCard: (m.corCard as string) || null,
      tarefas: [],
      pm: undefined,
    }));

    // Busca projeto pai se este for um módulo
    const projetoPaiId = (item.projetoPaiId as string) || null;
    let projetoPai = null;
    if (projetoPaiId) {
      const paiItem = arr.find((p: Record<string, unknown>) => p.id === projetoPaiId);
      if (paiItem) {
        projetoPai = {
          id: paiItem.id as string,
          nome: (paiItem.nome as string) || 'Projeto',
        };
      }
    }

    return {
      id: item.id as string,
      codigoInterno: (item.codigoInterno as string) || (item.id as string),
      nome: (item.nome as string) || 'Projeto (protótipo)',
      descricaoCurta: (item.descricaoCurta as string) || null,
      descricaoCompleta: (item.descricaoCompleta as string) || null,
      status: (item.status as JapProjectStatus) || 'DESENVOLVIMENTO',
      saude: (item.saude as JapProjectSaude) || 'NO_TRILHO',
      prioridade: 'MEDIA',
      visibilidade: 'TIME',
      dataInicio: (item.dataInicio as string) || null,
      dataTerminoPlanejada: (item.dataTerminoPlanejada as string) || null,
      prazoHard: (item.prazoHard as string) || null,
      categoria: (item.categoria as string) || null,
      tags: Array.isArray(item.tags) ? item.tags : [],
      setores: Array.isArray(item.setores) ? item.setores : [],
      complexidade: (item.complexidade as string) || null,
      ferramentas: Array.isArray(item.ferramentas) ? item.ferramentas : [],
      stakeholders: Array.isArray(item.stakeholders) ? item.stakeholders : [],
      orcamentoLancamento: null,
      custoManutencao: null,
      objetivo: (item.objetivo as string) || null,
      okrVinculado: (item.okrVinculado as string) || null,
      criteriosSucesso: Array.isArray(item.criteriosSucesso) ? item.criteriosSucesso : [],
      riscos: null,
      orcamentoEstimado: null,
      orcamentoRealizado: null,
      clienteInterno: null,
      camposCustomizados: null,
      templateOrigemId: null,
      corCard: (item.corCard as string) || null,
      pmId: (item.pmId as string) || '',
      criadoEm: (item.criadoEm as string) || new Date().toISOString(),
      atualizadoEm: (item.criadoEm as string) || new Date().toISOString(),
      membros: Array.isArray(item.membros) ? item.membros : [],
      tarefas: [],
      milestones: [],
      modulos,
      projetoPaiId,
      projetoPai,
      repositoriosGithub: Array.isArray(item.repositoriosGithub) ? item.repositoriosGithub : [],
    } as JapProject;
  } catch {
    return null;
  }
}

const TABS = [
  { path: '', label: 'Visão Geral' },
  { path: 'tarefas', label: 'Tarefas' },
  { path: 'time', label: 'Time' },
  { path: 'papeis', label: 'Papéis' },
  { path: 'notas', label: 'Notas' },
  { path: 'arquivos', label: 'Arquivos' },
  { path: 'log', label: 'Log' },
];

export default function ProjetoDetalhe() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<JapProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showNovoModuloModal, setShowNovoModuloModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyTab, setHistoryTab] = useState<string>('');
  const [projectLogs, setProjectLogs] = useState<JapActivityLogItem[]>([]);
  const { user } = useAuthGuard();
  const pageMeta = usePageMeta();
  const isAdmin = isUserAdmin(user);
  const isGerente = isUserGerente(user);
  const isMembro = user?.id && (project?.membros ?? []).some((m) => m.userId === user.id);
  const canCreateModulo = Boolean(project && (isMockProjectId(id!) || isAdmin || isMembro));
  
  // Lógica de permissão de edição:
  // - Módulos: todos os membros podem editar
  // - Projetos pai: apenas admin ou gerente podem editar
  const isModulo = Boolean(project?.projetoPaiId ?? project?.projetoPai);
  const canEdit = project ? (isModulo ? isMembro : (isAdmin || isGerente)) : false;

  // Define o título da página com o nome do projeto
  useEffect(() => {
    if (project?.nome && pageMeta?.setPageMeta) {
      pageMeta.setPageMeta(project.nome, 'Visão geral, plano, tarefas, time e mais');
    }
  }, [project, pageMeta]);

  const fetchProject = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    // Protótipo: não chama API para projetos fictícios; usa apenas dados locais
    if (isMockProjectId(id)) {
      const mock = getMockProjectById(id);
      setProject(mock ?? null);
      setLoading(false);
      return;
    }
    // Verifica primeiro se é um projeto salvo no localStorage (protótipo)
    const prototipo = getProjetoPrototipoById(id);
    if (prototipo) {
      setProject(prototipo);
      setLoading(false);
      return;
    }
    projetosService
      .buscarPorId(id)
      .then((res) => {
        const data = (res.data as { data?: JapProject })?.data;
        setProject(data ?? null);
      })
      .catch(() => {
        // Fallback: tenta mock se existir, senão mostra erro
        const mock = getMockProjectById(id);
        if (mock) {
          setProject(mock);
          setError(null);
        } else {
          setProject(null);
          setError('Projeto não encontrado.');
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  useEffect(() => {
    // Buscar logs do projeto quando disponível
    if (id) {
      projetosService.getLogs(id).then((res) => {
        const data = (res.data as { data?: JapActivityLogItem[] })?.data ?? [];
        setProjectLogs(Array.isArray(data) ? data : []);
      }).catch(() => setProjectLogs([]));
    }
  }, [id]);

  const handleStatusChange = (newStatus: JapProjectStatus) => {
    if (!id || !project) return;
    if (isMockProjectId(id)) {
      setProject({ ...project, status: newStatus });
      return;
    }
    projetosService.atualizar(id, { status: newStatus }).then((res) => {
      const data = (res.data as { data?: JapProject })?.data;
      if (data) setProject({ ...project, ...data });
    }).catch(() => {});
  };

  const handleSaudeChange = (saude: JapProjectSaude) => {
    if (!id || !project) return;
    if (isMockProjectId(id)) {
      setProject({ ...project, saude });
      return;
    }
    projetosService.atualizar(id, { saude }).then((res) => {
      const data = (res.data as { data?: JapProject })?.data;
      if (data) setProject({ ...project, saude: data.saude });
    }).catch(() => {});
  };

  const handleSaveEdit = (data: Partial<JapProject>) => {
    if (!project) return;
    if (isMockProjectId(project.id)) {
      setProject({ ...project, ...data });
      toast.success('Projeto atualizado (protótipo).');
      setShowEditModal(false);
      return;
    }
    projetosService.atualizar(project.id, data as Parameters<typeof projetosService.atualizar>[1]).then((res) => {
      const updated = (res.data as { data?: JapProject })?.data;
      if (updated) setProject({ ...project, ...updated });
      toast.success('Projeto atualizado.');
      setShowEditModal(false);
    }).catch(() => toast.error('Erro ao atualizar projeto.'));
  };

  if (!id) return <Navigate to="/projetos" replace />;
  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (error || !project) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-red-800">{error ?? 'Projeto não encontrado.'}</p>
        <button
          type="button"
          onClick={() => navigate('/projetos')}
          className="mt-4 text-sm font-medium text-red-600 hover:underline"
        >
          Voltar aos projetos
        </button>
      </div>
    );
  }

  const base = `/projetos/${id}`;
  const modulos = project.modulos ?? [];
  const tarefas = project.tarefas ?? [];
  const totalTarefas = tarefas.length;
  const concluidas = tarefas.filter((t) => t.status === 'CONCLUIDA').length;
  const atrasadas = tarefas.filter((t) => {
    if (!t.prazo || t.status === 'CONCLUIDA') return false;
    return new Date(t.prazo) < new Date();
  }).length;
  const bloqueadas = tarefas.filter((t) => t.status === 'BLOQUEADA').length;
  const progressPorTarefas = totalTarefas ? Math.round((concluidas / totalTarefas) * 100) : 0;
  const progressPorModulos = modulos.length > 0
    ? Math.round(
        modulos.reduce((acc, m) => {
          const t = m.tarefas ?? [];
          const total = t.length;
          const done = t.filter((x) => x.status === 'CONCLUIDA').length;
          return acc + (total ? (done / total) * 100 : 0);
        }, 0) / modulos.length
      )
    : null;
  const progressPct = progressPorModulos !== null ? progressPorModulos : progressPorTarefas;
  const membros = project.membros ?? [];
  const hoje = new Date().toISOString().slice(0, 10);
  const prazoHardPassou = project.prazoHard && project.prazoHard < hoje;
  const location = useLocation();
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
    <div className="space-y-6">
      {/* Container principal: barra de abas + detalhes do projeto */}
      {/* Barra de abas — sempre visível */}
      {!isTarefasTab ? (
        <div className="rounded-2xl border border-zinc-200 bg-white shadow-xl overflow-hidden transition-all duration-200">
          <div className="flex items-center gap-2 px-2 py-1">
          <div className="flex overflow-x-auto min-w-0 flex-1">
            {TABS.map((tab) => (
              <NavLink
                key={tab.path}
                to={tab.path ? `${base}/${tab.path}` : base}
                end={!tab.path}
                className={({ isActive }) =>
                  clsx(
                    'flex-shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors',
                    isActive
                      ? 'border-zinc-900 text-zinc-900'
                      : 'border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-700'
                  )
                }
              >
                {tab.label}
              </NavLink>
            ))}
          </div>
          <button
            type="button"
            onClick={() => navigate(isModulo && project.projetoPai ? `/projetos/${project.projetoPai.id}` : '/projetos')}
            className="flex-shrink-0 p-2 rounded-xl text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            title={isModulo && project.projetoPai ? 'Voltar ao projeto pai' : 'Voltar aos projetos'}
            aria-label={isModulo && project.projetoPai ? 'Voltar ao projeto pai' : 'Voltar aos projetos'}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        </div>

        {/* Detalhes do projeto — apenas na aba Visão Geral */}
        {isVisaoGeral && (
          <div className="border-t border-zinc-200 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                {isModulo && project.projetoPai && (
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <a
                      href={`/projetos/${project.projetoPai.id}`}
                      onClick={(e) => { e.preventDefault(); navigate(`/projetos/${project.projetoPai!.id}`); }}
                      className="text-sm text-zinc-600 hover:text-zinc-900 hover:underline"
                    >
                      ← Projeto pai: {project.projetoPai.nome}
                    </a>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative inline-block">
                    <select
                      value={project.status}
                      onChange={(e) => handleStatusChange(e.target.value as JapProjectStatus)}
                      className="appearance-none rounded-xl border-2 border-zinc-300 bg-white py-2 pl-3 pr-8 text-sm font-medium text-zinc-800 focus:border-zinc-500 focus:outline-none"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  </div>
                  <div className="flex gap-1">
                    {SAUDE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleSaudeChange(opt.value)}
                        className={clsx(
                          'rounded-xl px-4 py-2 text-sm font-medium text-white transition-opacity',
                          opt.color,
                          project.saude === opt.value ? 'ring-2 ring-offset-1 ring-zinc-500 shadow-md' : 'opacity-90 hover:opacity-100'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-4 w-full max-w-2xl">
                  <p className="text-xs text-zinc-500 mb-1">
                    Progresso geral{modulos.length > 0 ? ` (média de ${modulos.length} módulo(s))` : ''}
                  </p>
                  <ProgressBar value={progressPct} max={100} showLabel />
                  {modulos.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {modulos.map((m) => {
                        const mTarefas = m.tarefas ?? [];
                        const mTotal = mTarefas.length;
                        const mDone = mTarefas.filter((t) => t.status === 'CONCLUIDA').length;
                        const mPct = mTotal ? Math.round((mDone / mTotal) * 100) : 0;
                        return (
                          <div key={m.id} className="flex items-center gap-3">
                            <span className="text-xs text-zinc-600 w-32 truncate" title={m.nome}>{m.nome}</span>
                            <div className="flex-1">
                              <ProgressBar value={mPct} max={100} showLabel />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-6 text-sm text-zinc-600">
                  <span>
                    <strong>Início:</strong>{' '}
                    {project.dataInicio ? new Date(project.dataInicio).toLocaleDateString('pt-BR') : '—'}
                  </span>
                  <span>
                    <strong>Término planejado:</strong>{' '}
                    {project.dataTerminoPlanejada ? new Date(project.dataTerminoPlanejada).toLocaleDateString('pt-BR') : '—'}
                  </span>
                  <span className={prazoHardPassou ? 'text-red-600 font-medium' : ''}>
                    <strong>Prazo hard:</strong>{' '}
                    {project.prazoHard ? new Date(project.prazoHard).toLocaleDateString('pt-BR') : '—'}
                  </span>
                </div>
                {/* Resumo de tarefas */}
                <div className="mt-6 pt-5 border-t border-zinc-200">
                  <h3 className="text-sm font-semibold text-zinc-700 mb-3">Resumo</h3>
                  <div className="flex justify-center">
                    <div className="inline-grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 transition-all duration-200 hover:shadow-md hover:border-zinc-300">
                      <div className="rounded-lg bg-zinc-100 p-2">
                        <CheckSquare className="h-5 w-5 text-zinc-600" />
                      </div>
                      <div>
                        <p className="text-xl font-bold text-zinc-900">{totalTarefas}</p>
                        <p className="text-xs text-zinc-500">Total</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 transition-all duration-200 hover:shadow-md hover:border-emerald-300">
                      <div className="rounded-lg bg-emerald-100 p-2">
                        <CheckCircle className="h-5 w-5 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-xl font-bold text-zinc-900">{concluidas}</p>
                        <p className="text-xs text-zinc-500">Concluídas</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 transition-all duration-200 hover:shadow-md hover:border-amber-300">
                      <div className="rounded-lg bg-amber-100 p-2">
                        <AlertCircle className="h-5 w-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-xl font-bold text-zinc-900">{atrasadas}</p>
                        <p className="text-xs text-zinc-500">Atrasadas</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-3 transition-all duration-200 hover:shadow-md hover:border-red-300">
                      <div className="rounded-lg bg-red-100 p-2">
                        <Lock className="h-5 w-5 text-red-600" />
                      </div>
                      <div>
                        <p className="text-xl font-bold text-zinc-900">{bloqueadas}</p>
                        <p className="text-xs text-zinc-500">Bloqueadas</p>
                      </div>
                    </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex -space-x-2">
                  {membros.slice(0, 5).map((m) => (
                    <Avatar
                      key={m.userId}
                      initials={m.user?.name?.slice(0, 2).toUpperCase() ?? '?'}
                      size="sm"
                      className="ring-2 ring-white"
                    />
                  ))}
                  {membros.length > 5 && (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-200 text-xs font-medium text-zinc-600 ring-2 ring-white">
                      +{membros.length - 5}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowEditModal(true)}
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-zinc-400 bg-zinc-100 px-4 py-2 text-sm font-medium text-japhub-text hover:bg-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-400"
                >
                  <Pencil className="h-4 w-4" />
                  Editar
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      ) : (
        <div className="flex items-center gap-2 px-2 py-1">
          <div className="flex overflow-x-auto min-w-0 flex-1">
            {TABS.map((tab) => (
              <NavLink
                key={tab.path}
                to={tab.path ? `${base}/${tab.path}` : base}
                end={!tab.path}
                className={({ isActive }) =>
                  clsx(
                    'flex-shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors',
                    isActive
                      ? 'border-zinc-900 text-zinc-900'
                      : 'border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-700'
                  )
                }
              >
                {tab.label}
              </NavLink>
            ))}
          </div>
          <button
            type="button"
            onClick={() => navigate(isModulo && project.projetoPai ? `/projetos/${project.projetoPai.id}` : '/projetos')}
            className="flex-shrink-0 p-2 rounded-xl text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            title={isModulo && project.projetoPai ? 'Voltar ao projeto pai' : 'Voltar aos projetos'}
            aria-label={isModulo && project.projetoPai ? 'Voltar ao projeto pai' : 'Voltar aos projetos'}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        </div>
      )}

      {showEditModal && (
        <ModalEditarProjeto
          project={project}
          onClose={() => setShowEditModal(false)}
          onSave={handleSaveEdit}
        />
      )}

      {showNovoModuloModal && project && (
        <ModalNovoProjeto
          projetoPaiId={project.id}
          projetoNomePai={project.nome}
          onClose={() => setShowNovoModuloModal(false)}
          onCreated={(newId) => {
            setShowNovoModuloModal(false);
            fetchProject();
            navigate(`/projetos/${newId}`);
          }}
        />
      )}

      {isTarefasTab ? (
        <div style={{ background: 'transparent' }}>
          <Routes>
            <Route path="tarefas" element={<TarefasTab projectId={id} onShowHistory={() => handleShowHistory('tarefas')} />} />
          </Routes>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white shadow-xl overflow-hidden transition-all duration-200">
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
            <Route path="log" element={<LogTab projectId={id} onShowHistory={() => handleShowHistory('log')} />} />
            <Route path="*" element={<Navigate to={base} replace />} />
          </Routes>
        </div>
      )}

      {/* Modal de Histórico */}
      {showHistoryModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-zinc-200">
              <div className="flex items-center gap-3">
                <History className="h-5 w-5 text-zinc-600" />
                <h2 className="text-lg font-semibold text-zinc-900">
                  Histórico de Alterações - {getTabLabel(historyTab)}
                </h2>
              </div>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="p-2 rounded-xl hover:bg-zinc-100 text-zinc-500 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-4">
                {getLogsByTab(historyTab).length > 0 ? (
                  getLogsByTab(historyTab).map((log) => {
                    const formatted = formatLogEntry(log);
                    return (
                      <div key={log.id} className="border-l-2 border-zinc-200 pl-4 pb-4">
                        <div className="flex items-start gap-3">
                          <div className="w-2 h-2 rounded-full bg-zinc-400 mt-1.5" />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-zinc-900">{formatted.action}</p>
                            <p className="text-xs text-zinc-500 mt-1">Por {formatted.author} • {formatted.time}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-zinc-400">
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
