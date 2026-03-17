import { useState, useEffect, useMemo, type ReactNode } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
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
  arquivado?: boolean;
};

function statusBorderColor(_status: JapProjectStatus): string {
  return 'border-l-zinc-400';
}

function statusBadgeVariant(status: JapProjectStatus): 'default' | 'success' | 'warning' | 'danger' | 'neutral' {
  switch (status) {
    case 'CONCLUIDO':
      return 'success';
    case 'CANCELADO':
      return 'danger';
    case 'PAUSADO':
    case 'EM_REVISAO':
      return 'warning';
    default:
      return 'neutral';
  }
}

function saudeColor(_saude: JapProjectSaude): string {
  return 'bg-zinc-400';
}

function statusLabel(s: JapProjectStatus): string {
  const labels: Record<string, string> = {
    RASCUNHO: 'Rascunho',
    NAO_INICIADO: 'Não iniciado',
    EM_PLANEJAMENTO: 'Em planejamento',
    EM_ANDAMENTO: 'Em andamento',
    EM_REVISAO: 'Em revisão',
    PAUSADO: 'Pausado',
    CONCLUIDO: 'Concluído',
    CANCELADO: 'Cancelado',
  };
  return labels[s] ?? s;
}

const KANBAN_STATUSES: JapProjectStatus[] = [
  'NAO_INICIADO',
  'EM_PLANEJAMENTO',
  'EM_ANDAMENTO',
  'EM_REVISAO',
  'CONCLUIDO',
  'PAUSADO',
  'RASCUNHO',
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
        'rounded-xl border-2 border-zinc-300 bg-white p-3 cursor-grab active:cursor-grabbing text-left shadow-md hover:shadow-lg transition-shadow border-l-4 border-l-zinc-500',
        isDragging && 'opacity-80 shadow-xl z-50'
      )}
    >
      <h4 className="font-medium text-zinc-900 text-sm truncate">{project.nome}</h4>
      <p className="text-xs text-zinc-600 mt-0.5">{project.codigoInterno}</p>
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
  const sidebarGray = '#202121';
  return (
    <div
      ref={setNodeRef}
      className={clsx(
        'flex-shrink-0 w-[280px] rounded-xl overflow-hidden border-2 min-h-[140px] transition-colors',
        over ? 'border-white/30' : 'border-white/15'
      )}
      style={{ backgroundColor: sidebarGray }}
    >
      <div className="px-3 py-2.5 border-b border-white/15 bg-black/20">
        <h3 className="text-sm font-semibold text-white">{label}</h3>
        <span className="text-xs text-zinc-300">{count} projeto(s)</span>
      </div>
      <div className="p-2 space-y-2 min-h-[100px]" style={{ backgroundColor: sidebarGray }}>{children}</div>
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
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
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

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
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
  const [canCreateProject, setCanCreateProject] = useState(true);
  const [usandoMock, setUsandoMock] = useState(false);

  const setFilter = (filter: FilterTab) => {
    setSearchParams((p) => {
      p.set('filter', filter);
      return p;
    });
  };

  const apiFilter: ProjectListFilter = filterFromUrl === 'todos' ? 'meus' : filterFromUrl;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    projetosService
      .listar({ filter: apiFilter, search: search || undefined })
      .then((res) => {
        if (cancelled) return;
        const data = (res.data as ListProjectsResponse).data ?? [];
        setProjects(Array.isArray(data) ? data : []);
        setUsandoMock(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setProjects(buildMockProjects());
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
    if (filterFromUrl === 'favoritos') return list.filter((p) => p.favorito);
    return list.filter((p) => !p.arquivado);
  }, [projects, filterFromUrl, usandoMock]);

  const filteredBySearch = useMemo(() => {
    const base = filteredByFilter;
    if (!search.trim()) return base;
    const q = search.trim().toLowerCase();
    return base.filter(
      (p) =>
        p.nome.toLowerCase().includes(q) ||
        (p.codigoInterno?.toLowerCase().includes(q) ?? false)
    );
  }, [filteredByFilter, search]);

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
                'rounded-xl border border-zinc-200 bg-white p-4 border-l-4 shadow-card transition-all hover:shadow-card-hover cursor-pointer text-left relative group',
                statusBorderColor(p.status)
              )}
            >
              <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); }}
                  className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-400 hover:text-amber-500"
                  aria-label="Favoritar"
                >
                  <Star className="w-4 h-4" />
                </button>
              </div>
              <h3 className="font-semibold text-zinc-900 pr-8">{p.nome}</h3>
              <p className="text-xs text-zinc-400 mt-0.5">{p.codigoInterno}</p>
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
                <span className="text-xs text-zinc-600 truncate flex-1 min-w-0">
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
                  <tr key={p.id} className="border-b border-zinc-100 hover:bg-zinc-50/50">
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
                          onClick={() => navigate(`/projetos/${p.id}`)}
                          className="p-2 rounded-lg hover:bg-zinc-100 text-zinc-500 hover:text-zinc-700"
                          title="Abrir"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {}}
                          className="p-2 rounded-lg hover:bg-zinc-100 text-zinc-500 hover:text-amber-500"
                          title="Favoritar"
                        >
                          <Star className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setArchiveTarget(p)}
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
                    <p className="text-xs text-zinc-500">{p.codigoInterno}</p>
                  </div>
                  <div className="py-2 px-3 relative h-10">
                    <div
                      className="absolute inset-y-2 rounded-lg bg-zinc-400/80 hover:bg-zinc-500 cursor-pointer flex items-center px-2 min-w-[60px]"
                      style={{ left: `${left}%`, width: `${width}%` }}
                      onClick={() => navigate(`/projetos/${p.id}`)}
                      title={`${start.toLocaleDateString('pt-BR')} – ${end.toLocaleDateString('pt-BR')}`}
                    >
                      <span className="text-xs text-white truncate">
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
