import { useState, useEffect, useMemo, type ReactNode } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  List,
  FolderKanban,
  Star,
  Pin,
  Archive,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { projetosService, type ProjectListFilter, type ListProjectsResponse } from '@/services/projetos.service';
import type { JapProject, JapProjectStatus, JapProjectSaude } from '@/types/japstation';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingView } from '@/components/ui/LoadingView';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ModalNovoProjeto } from '@/components/projetos/ModalNovoProjeto';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { useJapPermissions } from '@/hooks/useJapPermissions';
import { DesignTokens } from '@/constants/designTokens';
import { formatDateBR, parseDateSafe } from '@/utils/formatDate';
import { PageToolbar } from '@/components/layout/PageToolbar';

type ViewMode = 'grid' | 'lista';

type FilterTab = ProjectListFilter | 'todos' | 'atrasados' | 'macros';

const FILTERS: { id: FilterTab; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'macros', label: 'Macros' },
  { id: 'meus', label: 'Meus' },
  { id: 'atrasados', label: 'Atrasados' },
  { id: 'favoritos', label: 'Favoritos' },
  { id: 'arquivo', label: 'Arquivo' },
];

const VIEWS: { id: ViewMode; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'grid', label: 'Grid', icon: LayoutGrid },
  { id: 'lista', label: 'Lista', icon: List },
];

type ProjectWithCount = JapProject & {
  _count?: { tarefas: number; milestones: number };
  pm?: { id: string; name: string | null; email: string | null };
  favorito?: boolean;
  pinned?: boolean;
  arquivado?: boolean;
};

/** Cores de card permitidas — tons claros para fundo, médios para borda-esquerda. */
const CARD_COLOR_CLASSES: Record<string, { bg: string; border: string; borderLeft: string; hoverBg: string }> = {
  blue:    { bg: '!bg-blue-100/95',    border: 'border-blue-200',    borderLeft: 'border-l-blue-400',    hoverBg: 'hover:!bg-blue-200/80' },
  violet:  { bg: '!bg-violet-100/95',  border: 'border-violet-200',  borderLeft: 'border-l-violet-400',  hoverBg: 'hover:!bg-violet-200/80' },
  emerald: { bg: '!bg-emerald-100/95', border: 'border-emerald-200', borderLeft: 'border-l-emerald-400', hoverBg: 'hover:!bg-emerald-200/80' },
  amber:   { bg: '!bg-amber-100/95',   border: 'border-amber-200',   borderLeft: 'border-l-amber-400',   hoverBg: 'hover:!bg-amber-200/80' },
  red:     { bg: '!bg-red-100/95',     border: 'border-red-200',     borderLeft: 'border-l-red-400',     hoverBg: 'hover:!bg-red-200/80' },
  orange:  { bg: '!bg-orange-100/95',  border: 'border-orange-200',  borderLeft: 'border-l-orange-400',  hoverBg: 'hover:!bg-orange-200/80' },
  slate:   { bg: '!bg-slate-100/95',   border: 'border-slate-200',   borderLeft: 'border-l-slate-400',   hoverBg: 'hover:!bg-slate-200/80' },
  zinc:    { bg: '!bg-zinc-100/95',    border: 'border-zinc-200',    borderLeft: 'border-l-zinc-400',    hoverBg: 'hover:!bg-zinc-200/80' },
};

function getCardBgClass(corCard?: string | null): string {
  if (!corCard) return '';
  return CARD_COLOR_CLASSES[corCard]?.bg ?? '';
}

function getCardBorderClass(corCard?: string | null): string {
  if (!corCard) return 'border-zinc-200';
  return CARD_COLOR_CLASSES[corCard]?.border ?? 'border-zinc-200';
}

function getCardBorderLeftClass(corCard?: string | null, status?: JapProjectStatus): string {
  if (corCard && CARD_COLOR_CLASSES[corCard]) {
    return CARD_COLOR_CLASSES[corCard].borderLeft;
  }
  return statusBorderLeftColor(status);
}

function getCardHoverClass(corCard?: string | null): string {
  if (corCard && CARD_COLOR_CLASSES[corCard]) {
    return `hover:shadow-card-hover ${CARD_COLOR_CLASSES[corCard].hoverBg}`;
  }
  return DesignTokens.card.hover;
}

/** Borda esquerda para lista (barra vertical na cor do projeto). */
function getCardListRowClass(corCard?: string | null, status?: JapProjectStatus): string {
  if (corCard && CARD_COLOR_CLASSES[corCard]) {
    return `border-l-4 ${CARD_COLOR_CLASSES[corCard].borderLeft}`;
  }
  return `border-l-4 ${statusBorderLeftColor(status)}`;
}

function statusBorderLeftColor(status?: JapProjectStatus): string {
  switch (status) {
    case 'CONCLUIDO':
    case 'MONITORAMENTO_MELHORIAS':
      return 'border-l-emerald-400';
    case 'CANCELADO':
      return 'border-l-red-400';
    case 'PAUSADO':
      return 'border-l-amber-400';
    case 'DESENVOLVIMENTO':
    case 'CODE_REVIEW':
    case 'TESTES':
      return 'border-l-blue-400';
    case 'DEPLOY':
      return 'border-l-violet-400';
    default:
      return 'border-l-zinc-300';
  }
}

function statusBadgeVariant(status: JapProjectStatus): 'default' | 'success' | 'warning' | 'danger' | 'neutral' {
  switch (status) {
    case 'CONCLUIDO':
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

function saudeColor(saude: JapProjectSaude): string {
  switch (saude) {
    case 'NO_TRILHO':
      return 'bg-emerald-500';
    case 'ATENCAO':
      return 'bg-amber-500';
    case 'EM_RISCO':
      return 'bg-red-500';
    default:
      return 'bg-zinc-400';
  }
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
    CONCLUIDO: 'Concluído',
    PAUSADO: 'Pausado',
    CANCELADO: 'Cancelado',
  };
  return labels[s] ?? s;
}


export function Projetos() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const rawFilter = (searchParams.get('filter') as FilterTab) || 'todos';
  const filterFromUrl = FILTERS.some((f) => f.id === rawFilter) ? rawFilter : 'todos';
  const macroIdFromUrl = searchParams.get('macro') || '';
  const [view, setView] = useState<ViewMode>('grid');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [projects, setProjects] = useState<ProjectWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showNovoModal, setShowNovoModal] = useState(false);
  const [novoModalCriarMacro, setNovoModalCriarMacro] = useState(false);
  const [novoModalMacroIdFixo, setNovoModalMacroIdFixo] = useState<string | undefined>(undefined);
  const [archiveTarget, setArchiveTarget] = useState<ProjectWithCount | null>(null);
  const { user } = useAuthGuard();
  const japPerms = useJapPermissions();
  const canCreateProject = japPerms.canCreateProjects || japPerms.canManagePlatform;
  const canCreateMacro = japPerms.canManagePlatform || japPerms.canCreateProjects;

  const setFilter = (filter: FilterTab) => {
    setSearchParams((p) => {
      p.set('filter', filter);
      if (filter !== 'macros') p.delete('macro');
      return p;
    });
  };

  const apiFilter: ProjectListFilter =
    filterFromUrl === 'todos' || filterFromUrl === 'atrasados' || filterFromUrl === 'macros'
      ? 'meus'
      : (filterFromUrl as ProjectListFilter);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    projetosService
      .listar({ filter: apiFilter, search: debouncedSearch || undefined })
      .then((res) => {
        if (cancelled) return;
        const data = (res.data as ListProjectsResponse).data ?? [];
        const base = Array.isArray(data) ? data : [];
        setProjects(base);
      })
      .catch(() => {
        if (cancelled) return;
        setProjects([]);
        setError('Não foi possível carregar os projetos. Tente novamente.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [apiFilter, debouncedSearch]);

  /** Só projetos “de lista” (módulos ficam dentro do detalhe do pai). */
  const projectsTopLevel = useMemo(
    () => projects.filter((p) => !p.projetoPaiId),
    [projects]
  );

  const opcoesMacroLista = useMemo(() => {
    return projectsTopLevel
      .filter((p) => p.ehProjetoMacro)
      .map((p) => ({ id: p.id, nome: p.nome, codigoInterno: p.codigoInterno }));
  }, [projectsTopLevel]);

  const macroNomeAtual = useMemo(() => {
    if (!macroIdFromUrl) return '';
    return projectsTopLevel.find((p) => p.id === macroIdFromUrl)?.nome ?? '';
  }, [macroIdFromUrl, projectsTopLevel]);

  const filteredByFilter = useMemo(() => {
    const list = projectsTopLevel as (ProjectWithCount & { favorito?: boolean; arquivado?: boolean; atrasado?: boolean })[];
    if (filterFromUrl === 'macros') {
      if (macroIdFromUrl) {
        return list.filter(
          (p) => p.projetoMacroId === macroIdFromUrl && !p.ehProjetoMacro
        );
      }
      return list.filter((p) => Boolean(p.ehProjetoMacro));
    }

    /** Todos / Meus: lista completa de raiz (inclui linhas macro). Outras abas: sem o card “agrupador” macro para não duplicar com a aba Macros. */
    const semProjetoMacro = list.filter((p) => !p.ehProjetoMacro);
    const base =
      filterFromUrl === 'todos' || filterFromUrl === 'meus' ? list : semProjetoMacro;

    if (filterFromUrl === 'atrasados') {
      const now = new Date();
      return base.filter(
        (p) => p.atrasado === true || (p.prazoHard && (parseDateSafe(p.prazoHard) ?? new Date()) < now)
      );
    }
    if (filterFromUrl === 'arquivo') return base.filter((p) => p.arquivado);
    if (filterFromUrl === 'favoritos') {
      return base.filter((p) => p.favorito ?? false);
    }
    return base.filter((p) => !p.arquivado);
  }, [projectsTopLevel, filterFromUrl, macroIdFromUrl]);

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
      (p as { pinned?: boolean }).pinned ?? false;
    return [...list].sort((a, b) => (getPinned(b) ? 1 : 0) - (getPinned(a) ? 1 : 0));
  }, [filteredByFilter, search]);

  const getPrefs = (p: ProjectWithCount) => ({
    favorito: p.favorito ?? false,
    pinned: (p as { pinned?: boolean }).pinned ?? false,
  });

  const toggleFavorito = (e: React.MouseEvent, p: ProjectWithCount) => {
    e.stopPropagation();
    const next = !getPrefs(p).favorito;
    projetosService.setPrefs(p.id, { favorito: next }).then(() => {
      setProjects((prev) => prev.map((x) => (x.id === p.id ? { ...x, favorito: next } : x)));
      toast.success(next ? 'Projeto adicionado aos favoritos' : 'Projeto removido dos favoritos');
    }).catch(() => toast.error('Erro ao atualizar favorito'));
  };

  const togglePin = (e: React.MouseEvent, p: ProjectWithCount) => {
    e.stopPropagation();
    const next = !getPrefs(p).pinned;
    projetosService.setPrefs(p.id, { pinned: next }).then(() => {
      setProjects((prev) => prev.map((x) => (x.id === p.id ? { ...x, pinned: next } : x)));
      toast.success(next ? 'Projeto fixado no topo' : 'Projeto desfixado');
    }).catch(() => toast.error('Erro ao fixar projeto'));
  };

  const progressPct = (p: ProjectWithCount & { progressoPct?: number }): number => {
    if (typeof p.progressoPct === 'number') return p.progressoPct;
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
    setNovoModalCriarMacro(false);
    setNovoModalMacroIdFixo(undefined);
    navigate(`/projetos/${projectId}`);
  };

  const showToolbarPrimary =
    (filterFromUrl === 'macros' && !macroIdFromUrl && canCreateMacro) ||
    (filterFromUrl === 'macros' && Boolean(macroIdFromUrl) && canCreateProject) ||
    (filterFromUrl !== 'macros' && canCreateProject);

  const primaryToolbarLabel =
    filterFromUrl === 'macros' && !macroIdFromUrl ? 'Novo projeto macro' : 'Novo projeto';

  const openNovoModal = () => {
    if (filterFromUrl === 'macros' && !macroIdFromUrl && canCreateMacro) {
      setNovoModalCriarMacro(true);
      setNovoModalMacroIdFixo(undefined);
    } else {
      setNovoModalCriarMacro(false);
      setNovoModalMacroIdFixo(
        filterFromUrl === 'macros' && macroIdFromUrl ? macroIdFromUrl : undefined
      );
    }
    setShowNovoModal(true);
  };

  const navigateToCard = (p: ProjectWithCount) => {
    const abreLinhaMacro =
      !macroIdFromUrl &&
      p.ehProjetoMacro &&
      (filterFromUrl === 'macros' || filterFromUrl === 'todos' || filterFromUrl === 'meus');
    if (abreLinhaMacro) {
      setSearchParams((sp) => {
        sp.set('filter', 'macros');
        sp.set('macro', p.id);
        return sp;
      });
      return;
    }
    navigate(`/projetos/${p.id}`);
  };

  return (
    <div className={DesignTokens.spacing.section}>
      {filterFromUrl === 'macros' && macroIdFromUrl && (
        <div className={clsx('mb-3 flex flex-wrap items-center gap-2', DesignTokens.typography.bodySmall)}>
          <button
            type="button"
            onClick={() =>
              setSearchParams((sp) => {
                sp.set('filter', 'macros');
                sp.delete('macro');
                return sp;
              })
            }
            className={clsx(
              'inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 font-medium',
              DesignTokens.text.secondary,
              'hover:bg-zinc-50 hover:text-zinc-900'
            )}
          >
            <ChevronLeft className="h-4 w-4" />
            Projetos macro
          </button>
          <span className={clsx(DesignTokens.text.tertiary)}>/</span>
          <span className={clsx('font-semibold', DesignTokens.text.primary)}>
            {macroNomeAtual || 'Macro'}
          </span>
          <span className={clsx(DesignTokens.text.tertiary)}>
            — projetos desta linha (módulos ficam dentro de cada projeto)
          </span>
        </div>
      )}

      <PageToolbar
        filters={FILTERS}
        activeFilter={filterFromUrl}
        onFilterChange={(id) => setFilter(id as FilterTab)}
        searchPlaceholder="Buscar por nome ou código..."
        searchValue={search}
        onSearchChange={setSearch}
        views={VIEWS}
        activeView={view}
        onViewChange={(id) => setView(id as ViewMode)}
        showPrimaryAction={showToolbarPrimary}
        primaryActionLabel={primaryToolbarLabel}
        onPrimaryAction={openNovoModal}
      />

      {loading && <LoadingView variant="embedded" message="Carregando projetos…" />}

      {!loading && error && (
        <EmptyState
          icon={<AlertCircle className="w-12 h-12" />}
          title="Erro ao carregar projetos"
          description={error}
          action={canCreateProject ? (
            <button
              type="button"
              onClick={() => setShowNovoModal(true)}
              className={DesignTokens.button.primary}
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
          description={
            filterFromUrl === 'macros' && !macroIdFromUrl
              ? 'Nenhum projeto macro cadastrado. Apenas admin ou head podem criar.'
              : filterFromUrl === 'macros' && macroIdFromUrl
                ? 'Nenhum projeto nesta linha ainda. Crie um projeto vinculado a este macro.'
                : 'Crie um projeto ou ajuste os filtros. Em Todos e Meus aparecem todos os projetos raiz, inclusive linhas macro; a aba Macros serve para ver só agrupadores ou os projetos de uma linha.'
          }
          action={
            showToolbarPrimary ? (
              <button type="button" onClick={openNovoModal} className={DesignTokens.button.primary}>
                {filterFromUrl === 'macros' && !macroIdFromUrl ? 'Criar projeto macro' : 'Criar projeto'}
              </button>
            ) : undefined
          }
        />
      )}

      {!loading && !error && view === 'grid' && filteredBySearch.length > 0 && (
        <div className={clsx('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3', DesignTokens.spacing.gap)}>
          {filteredBySearch.map((p) => (
            <div
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => navigateToCard(p)}
              onKeyDown={(e) => e.key === 'Enter' && navigateToCard(p)}
              className={clsx(
                DesignTokens.card.base,
                DesignTokens.card.padding,
                'border-l-4 cursor-pointer text-left relative group',
                getCardBgClass(p.corCard),
                getCardBorderClass(p.corCard),
                getCardBorderLeftClass(p.corCard, p.status),
                getCardHoverClass(p.corCard)
              )}
            >
              <div
                className={clsx(
                  'absolute top-3 right-3 flex items-center gap-0.5',
                  DesignTokens.animation.transition,
                  getPrefs(p).pinned || getPrefs(p).favorito ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                )}
              >
                <button
                  type="button"
                  onClick={(e) => togglePin(e, p)}
                  className={clsx(
                    DesignTokens.button.icon,
                    getPrefs(p).pinned ? DesignTokens.text.secondary : DesignTokens.text.muted
                  )}
                  aria-label={getPrefs(p).pinned ? 'Desfixar' : 'Fixar no topo'}
                  title={getPrefs(p).pinned ? 'Desfixar' : 'Fixar no topo'}
                >
                  <Pin className={clsx('w-5 h-5', getPrefs(p).pinned && 'fill-current')} />
                </button>
                <button
                  type="button"
                  onClick={(e) => toggleFavorito(e, p)}
                  className={clsx(
                    DesignTokens.button.icon,
                    getPrefs(p).favorito ? 'text-amber-500' : clsx(DesignTokens.text.muted, 'hover:text-amber-500')
                  )}
                  aria-label={getPrefs(p).favorito ? 'Remover dos favoritos' : 'Favoritar'}
                  title={getPrefs(p).favorito ? 'Remover dos favoritos' : 'Favoritar'}
                >
                  <Star className={clsx('w-5 h-5', getPrefs(p).favorito && 'fill-current')} />
                </button>
              </div>
              <h3 className={clsx(DesignTokens.typography.cardTitle, 'pr-16')}>{p.nome}</h3>
              <p className={clsx(DesignTokens.typography.cardSubtitle, 'mt-0.5')}>{p.codigoInterno}</p>
              <div className={clsx('mt-1.5 flex flex-wrap items-center gap-2')}>
                {p.ehProjetoMacro ? (
                  <Badge variant="neutral">Projeto macro</Badge>
                ) : null}
                {p.projetoMacro && !p.ehProjetoMacro ? (
                  <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>
                    Macro: {p.projetoMacro.nome}
                  </span>
                ) : null}
                {!macroIdFromUrl && p.ehProjetoMacro ? (
                  <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>
                    Clique para ver os projetos desta linha
                  </span>
                ) : null}
              </div>
              <div className="mt-3">
                <ProgressBar value={progressPct(p)} max={100} showLabel />
              </div>
              <div className={clsx('mt-3 flex flex-wrap items-center', DesignTokens.spacing.gapSmall)}>
                <Avatar
                  src={p.pm?.picture}
                  initials={p.pm?.name?.slice(0, 2).toUpperCase() ?? '?'}
                  size="sm"
                  className="flex-shrink-0"
                />
                <span className={clsx(DesignTokens.typography.bodySmall, 'truncate flex-1 min-w-0')}>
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
        <div className={clsx(DesignTokens.card.base, 'overflow-hidden')}>
          <div className="overflow-x-auto">
            <table className={clsx('w-full', DesignTokens.typography.body)}>
              <thead>
                <tr className={clsx('border-0', DesignTokens.bg.secondary)}>
                  <th className={clsx('text-left py-3 px-4', DesignTokens.typography.label)}>Nome</th>
                  <th className={clsx('text-left py-3 px-4', DesignTokens.typography.label)}>Código</th>
                  <th className={clsx('text-left py-3 px-4', DesignTokens.typography.label)}>PM</th>
                  <th className={clsx('text-left py-3 px-4', DesignTokens.typography.label)}>Status</th>
                  <th className={clsx('text-left py-3 px-4', DesignTokens.typography.label)}>Saúde</th>
                  <th className={clsx('text-left py-3 px-4', DesignTokens.typography.label)}>Progresso</th>
                  <th className={clsx('text-left py-3 px-4', DesignTokens.typography.label)}>Prazo Hard</th>
                  <th className={clsx('text-right py-3 px-4', DesignTokens.typography.label)}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredBySearch.map((p) => (
                  <tr
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => navigateToCard(p)}
                    onKeyDown={(e) => e.key === 'Enter' && navigateToCard(p)}
                    className={clsx(
                      'border-0 cursor-pointer',
                      DesignTokens.animation.transition,
                      getCardBgClass(p.corCard),
                      getCardListRowClass(p.corCard, p.status),
                      p.corCard ? 'hover:brightness-95' : 'hover:bg-zinc-50/50'
                    )}
                  >
                    <td className={clsx('py-3 px-4', DesignTokens.text.primary, 'font-medium')}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{p.nome}</span>
                        {p.ehProjetoMacro ? <Badge variant="neutral">Macro</Badge> : null}
                        {p.projetoMacro && !p.ehProjetoMacro ? (
                          <span className={clsx(DesignTokens.typography.bodySmall, 'font-normal', DesignTokens.text.tertiary)}>
                            ({p.projetoMacro.nome})
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className={clsx('py-3 px-4', DesignTokens.text.tertiary)}>{p.codigoInterno}</td>
                    <td className={clsx('py-3 px-4', DesignTokens.text.secondary)}>{p.pm?.name ?? '—'}</td>
                    <td className="py-3 px-4">
                      <Badge variant={statusBadgeVariant(p.status)}>{statusLabel(p.status)}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      <span className={clsx('inline-block w-2 h-2 rounded-full', saudeColor(p.saude))} />
                      <span className={clsx('ml-1.5', DesignTokens.text.secondary)}>{p.saude}</span>
                    </td>
                    <td className="py-3 px-4">
                      <ProgressBar value={progressPct(p)} max={100} className="max-w-[80px]" />
                    </td>
                    <td className={clsx('py-3 px-4', DesignTokens.text.secondary)}>
                      {formatDateBR(p.prazoHard)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className={clsx('flex items-center justify-end', DesignTokens.spacing.gapSmall, 'gap-1')}>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); navigate(`/projetos/${p.id}`); }}
                          className={clsx(DesignTokens.button.icon, 'p-2', DesignTokens.text.tertiary, 'hover:text-zinc-700')}
                          title="Abrir"
                        >
                          <ExternalLink className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => togglePin(e, p)}
                          className={clsx(
                            DesignTokens.button.icon,
                            'p-2',
                            getPrefs(p).pinned ? DesignTokens.text.secondary : clsx(DesignTokens.text.tertiary, 'hover:text-zinc-600')
                          )}
                          title={getPrefs(p).pinned ? 'Desfixar' : 'Fixar no topo'}
                        >
                          <Pin className={clsx('w-5 h-5', getPrefs(p).pinned && 'fill-current')} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => toggleFavorito(e, p)}
                          className={clsx(
                            DesignTokens.button.icon,
                            'p-2',
                            getPrefs(p).favorito ? 'text-amber-500' : clsx(DesignTokens.text.tertiary, 'hover:text-amber-500')
                          )}
                          title={getPrefs(p).favorito ? 'Remover dos favoritos' : 'Favoritar'}
                        >
                          <Star className={clsx('w-5 h-5', getPrefs(p).favorito && 'fill-current')} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setArchiveTarget(p); }}
                          className={clsx(DesignTokens.button.icon, 'p-2', DesignTokens.text.tertiary, 'hover:text-red-600')}
                          title="Arquivar"
                        >
                          <Archive className="w-5 h-5" />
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
          onClose={() => {
            setShowNovoModal(false);
            setNovoModalCriarMacro(false);
            setNovoModalMacroIdFixo(undefined);
          }}
          onCreated={handleCreated}
          criarComoProjetoMacro={novoModalCriarMacro}
          projetoMacroIdInicial={novoModalMacroIdFixo}
          listaMacrosDisponiveis={opcoesMacroLista}
        />
      )}
    </div>
  );
}
