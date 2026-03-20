import { useState, useEffect, useMemo, type ReactNode } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useDraggable } from '@dnd-kit/core';
import { useDroppable } from '@dnd-kit/core';
import {
  LayoutGrid,
  List,
  Columns3,
  GanttChart,
  FolderKanban,
  Plus,
  Search,
  Star,
  Pin,
  Archive,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { projetosService, type ProjectListFilter, type ListProjectsResponse } from '@/services/projetos.service';
import type { JapProject, JapProjectStatus, JapProjectSaude } from '@/types/japstation';
import { buildMockProjects } from '@/data/mockProjetos';
import { PageHeader } from '@/components/layout/PageHeader';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ModalNovoProjeto } from '@/components/projetos/ModalNovoProjeto';
import { useAuthGuard } from '@/hooks/useAuthGuard';

/** Apenas estes usuários podem criar projetos (top-level). Módulos podem ser criados por qualquer membro do projeto. */
const ALLOWED_PROJECT_CREATORS = ['helena', 'maira', 'admin', 'administrador'];
function canUserCreateProject(user: { name?: string | null; email?: string | null } | null): boolean {
  if (!user) return true;
  const name = (user.name ?? '').toLowerCase();
  const email = (user.email ?? '').toLowerCase();
  return ALLOWED_PROJECT_CREATORS.some((allow) => name.includes(allow) || email.includes(allow));
}

type ViewMode = 'grid' | 'lista' | 'kanban' | 'gantt';

type FilterTab = ProjectListFilter | 'todos' | 'atrasados';

const FILTERS: { id: FilterTab; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'meus', label: 'Meus' },
  { id: 'atrasados', label: 'Atrasados' },
  { id: 'favoritos', label: 'Favoritos' },
  { id: 'arquivo', label: 'Arquivo' },
];

const VIEWS: { id: ViewMode; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'grid', label: 'Grid', icon: LayoutGrid },
  { id: 'lista', label: 'Lista', icon: List },
  { id: 'kanban', label: 'Kanban', icon: Columns3 },
  { id: 'gantt', label: 'Gantt', icon: GanttChart },
];

type ProjectWithCount = JapProject & {
  _count?: { tarefas: number; milestones: number };
  pm?: { id: string; name: string | null; email: string | null };
  favorito?: boolean;
  pinned?: boolean;
  arquivado?: boolean;
};

/** Cores de card permitidas (tag/setor/prioridade) — tons claros. */
const CARD_COLOR_CLASSES: Record<string, { bg: string; border: string }> = {
  blue: { bg: 'bg-blue-100/95', border: 'border-blue-200' },
  violet: { bg: 'bg-violet-100/95', border: 'border-violet-200' },
  emerald: { bg: 'bg-emerald-100/95', border: 'border-emerald-200' },
  amber: { bg: 'bg-amber-100/95', border: 'border-amber-200' },
  red: { bg: 'bg-red-100/95', border: 'border-red-200' },
  orange: { bg: 'bg-orange-100/95', border: 'border-orange-200' },
  slate: { bg: 'bg-slate-100/95', border: 'border-slate-200' },
  zinc: { bg: 'bg-zinc-100/95', border: 'border-zinc-200' },
};

function getCardBgClass(corCard?: string | null): string {
  if (!corCard) return 'bg-white';
  return CARD_COLOR_CLASSES[corCard]?.bg ?? 'bg-white';
}

function getCardBorderClass(corCard?: string | null): string {
  if (!corCard) return 'border-zinc-200';
  return CARD_COLOR_CLASSES[corCard]?.border ?? 'border-zinc-200';
}

/** Borda esquerda para lista (barra vertical na cor do projeto). */
function getCardListRowClass(corCard?: string | null): string {
  if (!corCard) return 'border-l-4 border-l-zinc-200';
  const border = CARD_COLOR_CLASSES[corCard]?.border ?? 'border-zinc-200';
  const left = border.replace('border-', 'border-l-');
  return `border-l-4 ${left}`;
}

/** Cor de preenchimento da barra de progresso (Gantt) por projeto. */
const GANTT_BAR_FILL: Record<string, string> = {
  blue: 'bg-blue-500',
  violet: 'bg-violet-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
  orange: 'bg-orange-500',
  slate: 'bg-slate-500',
  zinc: 'bg-zinc-500',
};
function getGanttBarFillClass(corCard?: string | null): string {
  if (!corCard) return 'bg-zinc-500';
  return GANTT_BAR_FILL[corCard] ?? 'bg-zinc-500';
}

const PROTOTIPO_STORAGE_KEY = 'jap_projetos_prototipo';

/** Projetos salvos localmente quando o banco não está disponível (modo protótipo). 
 *  Filtra apenas projetos principais (sem projetoPaiId) — módulos não aparecem na lista.
 */
function getProjetosPrototipo(): ProjectWithCount[] {
  try {
    const raw = localStorage.getItem(PROTOTIPO_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(arr)) return [];
    // Filtra apenas projetos principais (módulos têm projetoPaiId)
    const principais = arr.filter((item: Record<string, unknown>) => !item.projetoPaiId);
    return principais.map((item: Record<string, unknown>) => ({
      id: item.id as string,
      codigoInterno: (item.codigoInterno as string) || (item.id as string),
      nome: (item.nome as string) || 'Projeto (protótipo)',
      descricaoCurta: (item.descricaoCurta as string) || null,
      descricaoCompleta: null,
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
      _count: { tarefas: 0, milestones: 0 },
      pm: undefined,
      favorito: false,
      pinned: false,
      arquivado: false,
    }));
  } catch {
    return [];
  }
}

function statusBorderColor(_status: JapProjectStatus): string {
  return 'border-l-zinc-400';
}

function statusBadgeVariant(status: JapProjectStatus): 'default' | 'success' | 'warning' | 'danger' | 'neutral' {
  switch (status) {
    case 'MONITORAMENTO_MELHORIAS':
      return 'success';
    case 'CANCELADO':
      return 'danger';
    case 'PAUSADO':
    case 'CODE_REVIEW':
      return 'warning';
    default:
      return 'neutral';
  }
}

function saudeColor(_saude: JapProjectSaude): string {
  return 'bg-zinc-400';
}

function statusLabel(s: JapProjectStatus): string {
  const labels: Record<JapProjectStatus, string> = {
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
  return labels[s] ?? s;
}

const KANBAN_STATUSES: JapProjectStatus[] = [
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

function KanbanCard({
  project,
  currentStatus,
  progressPct,
  onNavigate,
}: {
  project: ProjectWithCount;
  currentStatus: JapProjectStatus;
  progressPct: (p: ProjectWithCount) => number;
  onNavigate: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: project.id,
    data: { project, currentStatus },
  });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      onClick={(e) => { e.stopPropagation(); onNavigate(project.id); }}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onNavigate(project.id); } }}
      className={clsx(
        'rounded-xl border-2 p-3 cursor-grab active:cursor-grabbing text-left shadow-md hover:shadow-lg transition-shadow border-l-4 border-l-zinc-500',
        getCardBgClass(project.corCard),
        getCardBorderClass(project.corCard),
        isDragging && 'opacity-0 pointer-events-none'
      )}
    >
      <h4 className="font-medium text-zinc-900 text-sm truncate">{project.nome}</h4>
      <p className="text-xs text-zinc-700 mt-0.5">{project.codigoInterno}</p>
      <div className="mt-2">
        <ProgressBar value={progressPct(project)} max={100} className="h-1.5" />
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <Avatar initials={project.pm?.name?.slice(0, 2).toUpperCase() ?? '?'} size="sm" className="flex-shrink-0" />
        <span className="text-xs text-zinc-700 truncate flex-1">{project.pm?.name ?? '—'}</span>
      </div>
    </div>
  );
}

function KanbanColumn({
  statusKey,
  label,
  count,
  children,
  isOver,
}: {
  statusKey: JapProjectStatus;
  label: string;
  count: number;
  children: ReactNode;
  isOver?: boolean;
}) {
  const { setNodeRef, isOver: isOverDnd } = useDroppable({ id: statusKey });
  const over = isOver ?? isOverDnd;
  return (
    <div
      ref={setNodeRef}
      className={clsx(
        'flex-shrink-0 w-[280px] rounded-xl overflow-hidden border border-zinc-200 min-h-[140px] transition-colors bg-white shadow-lg',
        over && 'ring-2 ring-zinc-300 ring-offset-2'
      )}
    >
      <div className="px-3 py-2.5 border-b border-zinc-200 bg-zinc-50">
        <h3 className="text-sm font-semibold text-zinc-900">{label}</h3>
        <span className="text-xs text-zinc-600">{count} projeto(s)</span>
      </div>
      <div className="p-2 space-y-2 min-h-[100px] bg-zinc-50/50">{children}</div>
    </div>
  );
}

function KanbanBoard({
  filteredBySearch,
  progressPct,
  onNavigate,
  onStatusChange,
}: {
  filteredBySearch: ProjectWithCount[];
  progressPct: (p: ProjectWithCount) => number;
  onNavigate: (id: string) => void;
  onStatusChange: (projectId: string, newStatus: JapProjectStatus) => void;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over || over.id === active.id) return;
    const currentStatus = (active.data.current as { currentStatus?: JapProjectStatus })?.currentStatus;
    const newStatus = over.id as JapProjectStatus;
    if (!currentStatus || currentStatus === newStatus) return;
    if (!KANBAN_STATUSES.includes(newStatus)) return;
    const projectId = active.id as string;
    projetosService
      .atualizar(projectId, { status: newStatus } as { status: JapProjectStatus })
      .then(() => {
        onStatusChange(projectId, newStatus);
        toast.success(`Status atualizado para ${statusLabel(newStatus)}`);
      })
      .catch(() => toast.error('Erro ao atualizar status do projeto'));
  };

  const activeProject = activeId ? filteredBySearch.find((p) => p.id === activeId) : null;

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-4">
        {KANBAN_STATUSES.map((statusKey) => {
          const columnProjects = filteredBySearch.filter((p) => p.status === statusKey);
          return (
            <KanbanColumn
              key={statusKey}
              statusKey={statusKey}
              label={statusLabel(statusKey)}
              count={columnProjects.length}
            >
              {columnProjects.map((p) => (
                <KanbanCard
                  key={p.id}
                  project={p}
                  currentStatus={statusKey}
                  progressPct={progressPct}
                  onNavigate={onNavigate}
                />
              ))}
            </KanbanColumn>
          );
        })}
      </div>
      <DragOverlay dropAnimation={null}>
        {activeProject ? (
          <div
            className={clsx(
              'rounded-xl border-2 p-3 cursor-grabbing text-left shadow-xl border-l-4 border-l-zinc-500 w-[264px]',
              getCardBgClass(activeProject.corCard),
              getCardBorderClass(activeProject.corCard)
            )}
          >
            <h4 className="font-medium text-zinc-900 text-sm truncate">{activeProject.nome}</h4>
            <p className="text-xs text-zinc-700 mt-0.5">{activeProject.codigoInterno}</p>
            <div className="mt-2">
              <ProgressBar value={progressPct(activeProject)} max={100} className="h-1.5" />
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <Avatar initials={activeProject.pm?.name?.slice(0, 2).toUpperCase() ?? '?'} size="sm" className="flex-shrink-0" />
              <span className="text-xs text-zinc-700 truncate flex-1">{activeProject.pm?.name ?? '—'}</span>
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

export function Projetos() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const filterFromUrl = (searchParams.get('filter') as FilterTab) || 'todos';
  const [view, setView] = useState<ViewMode>('grid');
  const [search, setSearch] = useState('');
  const [projects, setProjects] = useState<ProjectWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showNovoModal, setShowNovoModal] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<ProjectWithCount | null>(null);
  const { user } = useAuthGuard();
  const canCreateProject = canUserCreateProject(user);
  const [usandoMock, setUsandoMock] = useState(false);
  /** Prefs locais quando está usando mock (sem API de prefs). */
  const [mockPrefsMap, setMockPrefsMap] = useState<Record<string, { favorito?: boolean; pinned?: boolean }>>({});

  const setFilter = (filter: FilterTab) => {
    setSearchParams((p) => {
      p.set('filter', filter);
      return p;
    });
  };

  const apiFilter: ProjectListFilter = filterFromUrl === 'todos' || filterFromUrl === 'atrasados' ? 'meus' : filterFromUrl as ProjectListFilter;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    projetosService
      .listar({ filter: apiFilter, search: search || undefined })
      .then((res) => {
        if (cancelled) return;
        const data = (res.data as ListProjectsResponse).data ?? [];
        const base = Array.isArray(data) ? data : [];
        setProjects([...base, ...getProjetosPrototipo()]);
        setUsandoMock(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setProjects([...buildMockProjects(), ...getProjetosPrototipo()]);
        setError(null);
        setUsandoMock(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [apiFilter, search]);

  const filteredByFilter = useMemo(() => {
    const list = projects as (ProjectWithCount & { favorito?: boolean; arquivado?: boolean; atrasado?: boolean })[];
    if (filterFromUrl === 'atrasados') {
      const now = new Date();
      return list.filter((p) => p.atrasado === true || (p.prazoHard && new Date(p.prazoHard) < now));
    }
    if (!usandoMock) return projects;
    if (filterFromUrl === 'arquivo') return list.filter((p) => p.arquivado);
    if (filterFromUrl === 'favoritos') {
      return list.filter((p) => mockPrefsMap[p.id]?.favorito ?? p.favorito ?? false);
    }
    return list.filter((p) => !p.arquivado);
  }, [projects, filterFromUrl, usandoMock, mockPrefsMap]);

  const filteredBySearch = useMemo(() => {
    const base = filteredByFilter;
    let list = base;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = base.filter(
        (p) =>
          p.nome.toLowerCase().includes(q) ||
          (p.codigoInterno?.toLowerCase().includes(q) ?? false)
      );
    }
    const getPinned = (p: ProjectWithCount) =>
      usandoMock ? (mockPrefsMap[p.id]?.pinned ?? (p as { pinned?: boolean }).pinned ?? false) : ((p as { pinned?: boolean }).pinned ?? false);
    return [...list].sort((a, b) => (getPinned(b) ? 1 : 0) - (getPinned(a) ? 1 : 0));
  }, [filteredByFilter, search, usandoMock, mockPrefsMap]);

  const getPrefs = (p: ProjectWithCount) => ({
    favorito: usandoMock ? (mockPrefsMap[p.id]?.favorito ?? p.favorito ?? false) : (p.favorito ?? false),
    pinned: usandoMock ? (mockPrefsMap[p.id]?.pinned ?? (p as { pinned?: boolean }).pinned ?? false) : ((p as { pinned?: boolean }).pinned ?? false),
  });

  const toggleFavorito = (e: React.MouseEvent, p: ProjectWithCount) => {
    e.stopPropagation();
    const next = !getPrefs(p).favorito;
    if (usandoMock) {
      setMockPrefsMap((prev) => ({ ...prev, [p.id]: { ...prev[p.id], favorito: next } }));
      return;
    }
    projetosService.setPrefs(p.id, { favorito: next }).then(() => {
      setProjects((prev) => prev.map((x) => (x.id === p.id ? { ...x, favorito: next } : x)));
      toast.success(next ? 'Projeto adicionado aos favoritos' : 'Projeto removido dos favoritos');
    }).catch(() => toast.error('Erro ao atualizar favorito'));
  };

  const togglePin = (e: React.MouseEvent, p: ProjectWithCount) => {
    e.stopPropagation();
    const next = !getPrefs(p).pinned;
    if (usandoMock) {
      setMockPrefsMap((prev) => ({ ...prev, [p.id]: { ...prev[p.id], pinned: next } }));
      return;
    }
    projetosService.setPrefs(p.id, { pinned: next }).then(() => {
      setProjects((prev) => prev.map((x) => (x.id === p.id ? { ...x, pinned: next } : x)));
      toast.success(next ? 'Projeto fixado no topo' : 'Projeto desfixado');
    }).catch(() => toast.error('Erro ao fixar projeto'));
  };

  const progressPct = (p: ProjectWithCount & { progressMock?: number }): number => {
    if (typeof (p as { progressMock?: number }).progressMock === 'number') return (p as { progressMock: number }).progressMock;
    const total = p._count?.tarefas ?? 0;
    if (total === 0) return 0;
    const tarefas = (p as JapProject).tarefas;
    if (!tarefas || !Array.isArray(tarefas)) return 0;
    const done = tarefas.filter((t) => t.status === 'CONCLUIDA').length;
    return Math.round((done / total) * 100);
  };

  const handleArchive = () => {
    if (!archiveTarget) return;
    projetosService.arquivar(archiveTarget.id).then(() => {
      setProjects((prev) => prev.filter((x) => x.id !== archiveTarget.id));
      setArchiveTarget(null);
    }).catch(() => {});
  };

  const handleCreated = (projectId: string) => {
    setShowNovoModal(false);
    navigate(`/projetos/${projectId}`);
  };


  const barClass = 'h-10 flex items-center';
  return (
    <div className="space-y-6">
      <div className="flex flex-nowrap items-center gap-2 w-full overflow-x-auto pb-1">
        {FILTERS.map((f, i) => (
          <button
            key={`${f.id}-${i}`}
            type="button"
            onClick={() => setFilter(f.id)}
            className={clsx(
              'flex-shrink-0 h-10 inline-flex items-center px-3 rounded-lg text-sm font-medium transition-colors shadow-md',
              filterFromUrl === f.id
                ? 'bg-zinc-800 text-white shadow-lg'
                : 'bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:shadow-lg'
            )}
          >
            {f.label}
          </button>
        ))}
        <div className={clsx('flex-1 min-w-0 flex items-center rounded-lg border border-zinc-200 bg-white pl-3 pr-2 text-sm shadow-md', barClass)}>
          <Search className="w-4 h-4 text-zinc-400 flex-shrink-0 mr-2" />
          <input
            type="text"
            placeholder="Buscar por nome ou código..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-0 w-full outline-none py-0 h-full min-h-0 bg-transparent"
          />
        </div>
        <div className={clsx('flex-shrink-0 flex items-center rounded-xl border border-zinc-200 bg-white px-1 shadow-dashboard-card', barClass)}>
          {VIEWS.map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                className={clsx(
                  'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-sm font-medium transition-colors',
                  view === v.id
                    ? 'bg-zinc-800 text-white shadow-md'
                    : 'bg-transparent text-zinc-600 hover:bg-zinc-100'
                )}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {v.label}
              </button>
            );
          })}
        </div>
        {canCreateProject && (
          <button
            type="button"
            onClick={() => setShowNovoModal(true)}
            className={clsx('flex-shrink-0 inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 shadow-md hover:shadow-lg', barClass)}
          >
            <Plus className="w-4 h-4 flex-shrink-0" />
            Novo Projeto
          </button>
        )}
      </div>

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-zinc-200 bg-white p-4">
              <Skeleton className="h-5 w-3/4 mb-2" />
              <Skeleton className="h-3 w-1/2 mb-4" />
              <Skeleton className="h-2 w-full mb-4" />
              <Skeleton className="h-8 w-full rounded-full" />
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <EmptyState
          icon={<AlertCircle className="w-12 h-12" />}
          title="Erro ao carregar projetos"
          description={error}
          action={canCreateProject ? (
            <button
              type="button"
              onClick={() => setShowNovoModal(true)}
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Criar primeiro projeto
            </button>
          ) : undefined}
        />
      )}

      {!loading && !error && filteredBySearch.length === 0 && (
        <EmptyState
          icon={<FolderKanban className="w-12 h-12" />}
          title="Nenhum projeto encontrado"
          description="Crie um projeto ou ajuste os filtros."
          action={canCreateProject ? (
            <button
              type="button"
              onClick={() => setShowNovoModal(true)}
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Criar primeiro projeto
            </button>
          ) : undefined}
        />
      )}

      {!loading && !error && view === 'grid' && filteredBySearch.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBySearch.map((p) => (
            <div
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/projetos/${p.id}`)}
              onKeyDown={(e) => e.key === 'Enter' && navigate(`/projetos/${p.id}`)}
              className={clsx(
                'rounded-xl border p-4 border-l-4 shadow-card transition-all hover:shadow-card-hover cursor-pointer text-left relative group',
                getCardBgClass(p.corCard),
                getCardBorderClass(p.corCard),
                statusBorderColor(p.status)
              )}
            >
              <div
                className={clsx(
                  'absolute top-3 right-3 flex items-center gap-0.5 transition-opacity',
                  getPrefs(p).pinned || getPrefs(p).favorito ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                )}
              >
                <button
                  type="button"
                  onClick={(e) => togglePin(e, p)}
                  className={clsx(
                    'p-1.5 rounded-lg hover:bg-zinc-100',
                    getPrefs(p).pinned ? 'text-zinc-700' : 'text-zinc-400 hover:text-zinc-600'
                  )}
                  aria-label={getPrefs(p).pinned ? 'Desfixar' : 'Fixar no topo'}
                  title={getPrefs(p).pinned ? 'Desfixar' : 'Fixar no topo'}
                >
                  <Pin className={clsx('w-4 h-4', getPrefs(p).pinned && 'fill-current')} />
                </button>
                <button
                  type="button"
                  onClick={(e) => toggleFavorito(e, p)}
                  className={clsx(
                    'p-1.5 rounded-lg hover:bg-zinc-100',
                    getPrefs(p).favorito ? 'text-amber-500' : 'text-zinc-400 hover:text-amber-500'
                  )}
                  aria-label={getPrefs(p).favorito ? 'Remover dos favoritos' : 'Favoritar'}
                  title={getPrefs(p).favorito ? 'Remover dos favoritos' : 'Favoritar'}
                >
                  <Star className={clsx('w-4 h-4', getPrefs(p).favorito && 'fill-current')} />
                </button>
              </div>
              <h3 className="font-semibold text-zinc-900 pr-16">{p.nome}</h3>
              <p className="text-xs text-zinc-700 mt-0.5">{p.codigoInterno}</p>
              <div className="mt-3">
                <ProgressBar value={progressPct(p)} max={100} showLabel />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Avatar
                  src={null}
                  initials={p.pm?.name?.slice(0, 2).toUpperCase() ?? '?'}
                  size="sm"
                  className="flex-shrink-0"
                />
                <span className="text-xs text-zinc-700 truncate flex-1 min-w-0">
                  {p.pm?.name ?? 'Sem PM'}
                </span>
                <Badge variant={statusBadgeVariant(p.status)}>{statusLabel(p.status)}</Badge>
                <span className={clsx('w-2 h-2 rounded-full flex-shrink-0', saudeColor(p.saude))} title={p.saude} />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && view === 'lista' && filteredBySearch.length > 0 && (
        <div className="rounded-xl border border-zinc-200 bg-white shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50">
                  <th className="text-left py-3 px-4 font-medium text-zinc-700">Nome</th>
                  <th className="text-left py-3 px-4 font-medium text-zinc-700">Código</th>
                  <th className="text-left py-3 px-4 font-medium text-zinc-700">PM</th>
                  <th className="text-left py-3 px-4 font-medium text-zinc-700">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-zinc-700">Saúde</th>
                  <th className="text-left py-3 px-4 font-medium text-zinc-700">Progresso</th>
                  <th className="text-left py-3 px-4 font-medium text-zinc-700">Prazo Hard</th>
                  <th className="text-right py-3 px-4 font-medium text-zinc-700">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredBySearch.map((p) => (
                  <tr
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/projetos/${p.id}`)}
                    onKeyDown={(e) => e.key === 'Enter' && navigate(`/projetos/${p.id}`)}
                    className={clsx(
                      'border-b border-zinc-100 transition-colors cursor-pointer',
                      getCardBgClass(p.corCard),
                      getCardListRowClass(p.corCard),
                      p.corCard ? 'hover:brightness-95' : 'hover:bg-zinc-50/50'
                    )}
                  >
                    <td className="py-3 px-4 font-medium text-zinc-900">{p.nome}</td>
                    <td className="py-3 px-4 text-zinc-500">{p.codigoInterno}</td>
                    <td className="py-3 px-4 text-zinc-600">{p.pm?.name ?? '—'}</td>
                    <td className="py-3 px-4">
                      <Badge variant={statusBadgeVariant(p.status)}>{statusLabel(p.status)}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      <span className={clsx('inline-block w-2 h-2 rounded-full', saudeColor(p.saude))} />
                      <span className="ml-1.5 text-zinc-600">{p.saude}</span>
                    </td>
                    <td className="py-3 px-4">
                      <ProgressBar value={progressPct(p)} max={100} className="max-w-[80px]" />
                    </td>
                    <td className="py-3 px-4 text-zinc-600">
                      {p.prazoHard ? new Date(p.prazoHard).toLocaleDateString('pt-BR') : '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); navigate(`/projetos/${p.id}`); }}
                          className="p-2 rounded-lg hover:bg-zinc-100 text-zinc-500 hover:text-zinc-700"
                          title="Abrir"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => togglePin(e, p)}
                          className={clsx(
                            'p-2 rounded-lg hover:bg-zinc-100',
                            getPrefs(p).pinned ? 'text-zinc-700' : 'text-zinc-500 hover:text-zinc-600'
                          )}
                          title={getPrefs(p).pinned ? 'Desfixar' : 'Fixar no topo'}
                        >
                          <Pin className={clsx('w-4 h-4', getPrefs(p).pinned && 'fill-current')} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => toggleFavorito(e, p)}
                          className={clsx(
                            'p-2 rounded-lg hover:bg-zinc-100',
                            getPrefs(p).favorito ? 'text-amber-500' : 'text-zinc-500 hover:text-amber-500'
                          )}
                          title={getPrefs(p).favorito ? 'Remover dos favoritos' : 'Favoritar'}
                        >
                          <Star className={clsx('w-4 h-4', getPrefs(p).favorito && 'fill-current')} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setArchiveTarget(p); }}
                          className="p-2 rounded-lg hover:bg-zinc-100 text-zinc-500 hover:text-red-600"
                          title="Arquivar"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && !error && view === 'kanban' && filteredBySearch.length > 0 && (
        <KanbanBoard
          filteredBySearch={filteredBySearch}
          progressPct={progressPct}
          onNavigate={(id) => navigate(`/projetos/${id}`)}
          onStatusChange={(projectId, newStatus) => {
            setProjects((prev) =>
              prev.map((p) => (p.id === projectId ? { ...p, status: newStatus } : p))
            );
          }}
        />
      )}

      {!loading && !error && view === 'gantt' && filteredBySearch.length > 0 && (
        <div className="rounded-xl border border-zinc-200 bg-white overflow-x-auto">
          <div className="min-w-[800px]">
            <div className="grid grid-cols-[200px_1fr] border-b border-zinc-200 bg-zinc-50">
              <div className="py-2 px-3 font-medium text-zinc-700 text-sm">Projeto</div>
              <div className="py-2 px-3 font-medium text-zinc-700 text-sm">Timeline</div>
            </div>
            {filteredBySearch.map((p) => {
              const start = p.dataInicio ? new Date(p.dataInicio) : new Date();
              const end = p.dataTerminoPlanejada ? new Date(p.dataTerminoPlanejada) : new Date(start.getTime() + 90 * 24 * 60 * 60 * 1000);
              const minStart = new Date(start);
              minStart.setDate(minStart.getDate() - 7);
              const maxEnd = new Date(end);
              maxEnd.setDate(maxEnd.getDate() + 7);
              const total = maxEnd.getTime() - minStart.getTime();
              const left = ((start.getTime() - minStart.getTime()) / total) * 100;
              const width = Math.max(5, ((end.getTime() - start.getTime()) / total) * 100);
              return (
                <div
                  key={p.id}
                  className="grid grid-cols-[200px_1fr] border-b border-zinc-100 hover:bg-zinc-50/50"
                >
                  <div
                    className="py-2 px-3 cursor-pointer"
                    onClick={() => navigate(`/projetos/${p.id}`)}
                  >
                    <p className="font-medium text-zinc-900 text-sm truncate">{p.nome}</p>
                    <p className="text-xs text-zinc-700">{p.codigoInterno}</p>
                  </div>
                  <div className="py-2 px-3 relative h-10">
                    <div
                      className="absolute inset-y-2 left-0 right-0 rounded-lg bg-zinc-200 overflow-hidden cursor-pointer flex items-center"
                      onClick={() => navigate(`/projetos/${p.id}`)}
                      title={`${start.toLocaleDateString('pt-BR')} – ${end.toLocaleDateString('pt-BR')} · ${progressPct(p)}%`}
                    >
                      <div
                        className={clsx('h-full rounded-l-lg transition-[width] min-w-0', getGanttBarFillClass(p.corCard))}
                        style={{ width: `${Math.min(100, Math.max(0, progressPct(p)))}%` }}
                      />
                      <span className="absolute inset-0 flex items-center justify-center text-xs font-medium text-zinc-700 pointer-events-none">
                        {progressPct(p)}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!loading && !error && (view === 'kanban' || view === 'gantt') && filteredBySearch.length === 0 && (
        <EmptyState
          icon={view === 'kanban' ? <Columns3 className="w-12 h-12" /> : <GanttChart className="w-12 h-12" />}
          title={view === 'kanban' ? 'Nenhum projeto para Kanban' : 'Nenhum projeto para Gantt'}
          description="Ajuste os filtros ou crie um projeto."
        />
      )}

      <ConfirmDialog
        open={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchive}
        title="Arquivar projeto"
        message="O projeto será arquivado (status Cancelado). Deseja continuar?"
        confirmLabel="Arquivar"
        variant="danger"
      />

      {showNovoModal && (
        <ModalNovoProjeto
          onClose={() => setShowNovoModal(false)}
          onCreated={handleCreated}
        />
      )}
    </div>
  );
}
