import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  FileText,
  Link2,
  Plus,
  Search,
  Trash2,
  Video,
  BookMarked,
  ChevronDown,
  Calendar,
  Tag,
  Eye,
  Loader2,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';
import { TreinamentosSecaoTabs } from '@/components/treinamentos/TreinamentosSecaoTabs';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import type { ConhecimentoCategoria, ConhecimentoMaterial } from '@/types/conhecimento';
import { knowledgeService, type KnowledgeMaterial } from '@/services/knowledge.service';

function canManageMateriais(user: { role?: string | null } | null): boolean {
  if (!user) return true;
  const r = (user.role || '').toUpperCase();
  return r !== 'VISUALIZADOR';
}

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'guia', label: 'Guias' },
  { id: 'gravacao', label: 'Gravações' },
  { id: 'pdf', label: 'PDFs' },
  { id: 'link', label: 'Links' },
] as const;

type FiltroId = (typeof FILTROS)[number]['id'];

const SECAO_META: Record<
  ConhecimentoCategoria,
  { titulo: string; etiqueta: string; descricao: string; ordem: number }
> = {
  guia: {
    titulo: 'Guias',
    etiqueta: 'Guia',
    descricao: 'Passo a passo, manuais internos e materiais de referência para o dia a dia.',
    ordem: 0,
  },
  gravacao: {
    titulo: 'Gravações',
    etiqueta: 'Gravação',
    descricao: 'Links para vídeos de treinamentos, webinars e sessões gravadas.',
    ordem: 1,
  },
  pdf: {
    titulo: 'PDFs e documentos',
    etiqueta: 'PDF',
    descricao: 'Arquivos PDF, apresentações e documentos para download ou visualização.',
    ordem: 2,
  },
  link: {
    titulo: 'Links úteis',
    etiqueta: 'Link',
    descricao: 'Sites externos, wikis, ferramentas e recursos complementares.',
    ordem: 3,
  },
};

const categoriaIcon = {
  guia: BookMarked,
  gravacao: Video,
  pdf: FileText,
  link: Link2,
} as const;

const ICON_COLORS: Record<ConhecimentoCategoria, { bg: string; text: string }> = {
  guia: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  gravacao: { bg: 'bg-violet-100', text: 'text-violet-700' },
  pdf: { bg: 'bg-amber-100', text: 'text-amber-700' },
  link: { bg: 'bg-sky-100', text: 'text-sky-700' },
};

function toConhecimento(km: KnowledgeMaterial): ConhecimentoMaterial {
  return {
    id: km.id,
    categoria: km.categoria as ConhecimentoCategoria,
    titulo: km.titulo,
    resumo: km.resumo,
    url: km.url,
    atualizadoEm: km.atualizadoEm,
    tags: km.tags ?? [],
  };
}

function parseTags(raw: string): string[] {
  return raw
    .split(/[,;]/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/* ──────────────────────────── Material Row ──────────────────────────── */

interface MaterialRowProps {
  item: ConhecimentoMaterial;
  podeEditar: boolean;
  onRequestRemove: (item: ConhecimentoMaterial) => void;
  onView: (item: ConhecimentoMaterial) => void;
}

function MaterialRow({ item, podeEditar, onRequestRemove, onView }: MaterialRowProps) {
  const Icon = categoriaIcon[item.categoria];
  const colors = ICON_COLORS[item.categoria];
  const dataStr = formatDate(item.atualizadoEm);

  return (
    <button
      type="button"
      onClick={() => onView(item)}
      className={clsx(
        'group flex w-full items-center gap-3.5 rounded-xl px-3.5 py-3 text-left',
        DesignTokens.animation.transition,
        'hover:bg-zinc-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-300 focus-visible:ring-offset-1',
      )}
    >
      <span
        className={clsx(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm',
          colors.bg,
          colors.text,
        )}
        aria-hidden
      >
        <Icon className="h-4.5 w-4.5" strokeWidth={2} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className={clsx(DesignTokens.typography.label, '!text-zinc-900 leading-snug group-hover:underline')}>
            {item.titulo}
          </span>
          <span className={clsx(
            'rounded-md px-1.5 py-px text-[10px] font-bold uppercase tracking-wider',
            colors.bg, colors.text,
          )}>
            {SECAO_META[item.categoria].etiqueta}
          </span>
        </div>
        <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 line-clamp-1 leading-relaxed')}>
          {item.resumo}
        </p>
        {item.tags.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {item.tags.map((t) => (
              <span
                key={t}
                className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold leading-none text-zinc-600"
              >
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2.5 self-start sm:self-center">
        <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-400 shrink-0 tabular-nums hidden sm:inline')}>
          {dataStr}
        </span>
        <Eye className="h-4 w-4 shrink-0 text-zinc-300 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
        {podeEditar && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onRequestRemove(item);
            }}
            className={clsx(
              DesignTokens.button.icon,
              '-mr-1 p-1.5 text-zinc-300 opacity-0 transition-opacity group-hover:opacity-100 hover:!bg-red-50 hover:!text-red-600',
            )}
            aria-label={`Remover ${item.titulo}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </button>
  );
}

/* ──────────────────────────── Seção colapsável ──────────────────────────── */

function SecaoCategoria({
  cat,
  lista,
  podeEditar,
  onRequestRemove,
  onView,
  defaultOpen,
}: {
  cat: ConhecimentoCategoria;
  lista: ConhecimentoMaterial[];
  podeEditar: boolean;
  onRequestRemove: (item: ConhecimentoMaterial) => void;
  onView: (item: ConhecimentoMaterial) => void;
  defaultOpen: boolean;
}) {
  const [aberto, setAberto] = useState(defaultOpen);
  const meta = SECAO_META[cat];
  const CatIcon = categoriaIcon[cat];
  const colors = ICON_COLORS[cat];

  if (lista.length === 0) return null;

  return (
    <section
      className={clsx(
        'overflow-hidden rounded-2xl ring-1 ring-zinc-200/80',
        DesignTokens.animation.transition,
      )}
      aria-labelledby={`sec-${cat}`}
    >
      <button
        type="button"
        onClick={() => setAberto((o) => !o)}
        className={clsx(
          'flex w-full items-center gap-3.5 px-5 py-3.5 text-left',
          DesignTokens.animation.transition,
          'bg-zinc-50/80 hover:bg-zinc-100/80',
        )}
        aria-expanded={aberto}
        id={`sec-${cat}-toggle`}
      >
        <span
          className={clsx(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm',
            colors.bg,
            colors.text,
          )}
          aria-hidden
        >
          <CatIcon className="h-4 w-4" strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={`sec-${cat}`} className={clsx(DesignTokens.typography.sectionTitle)}>
            {meta.titulo}
          </h3>
          <p className={clsx(DesignTokens.typography.bodySmall, 'line-clamp-1')}>
            {meta.descricao}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <span className={clsx(
            'rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums',
            colors.bg, colors.text,
          )}>
            {lista.length}
          </span>
          <ChevronDown
            className={clsx(
              'h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200',
              aberto && 'rotate-180',
            )}
            aria-hidden
          />
        </div>
      </button>
      {aberto && (
        <div className="divide-y divide-zinc-100/80 bg-white px-2 py-1" role="region" aria-labelledby={`sec-${cat}-toggle`}>
          {lista.map((item) => (
            <MaterialRow
              key={item.id}
              item={item}
              podeEditar={podeEditar}
              onRequestRemove={onRequestRemove}
              onView={onView}
            />
          ))}
        </div>
      )}
    </section>
  );
}

/* ──────────────────────────── Modal de visualização ──────────────────────────── */

function VisualizarMaterialModal({
  item,
  open,
  onClose,
}: {
  item: ConhecimentoMaterial | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!item) return null;

  const Icon = categoriaIcon[item.categoria];
  const colors = ICON_COLORS[item.categoria];
  const meta = SECAO_META[item.categoria];
  const href = item.url && item.url !== '#' ? item.url : null;

  return (
    <Modal open={open} onClose={onClose} title={item.titulo} className="w-full max-w-lg">
      <div className="space-y-5">
        {/* Header visual */}
        <div className="flex items-start gap-4">
          <span
            className={clsx(
              'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm',
              colors.bg,
              colors.text,
            )}
            aria-hidden
          >
            <Icon className="h-5 w-5" strokeWidth={2} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={clsx(
                'rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider',
                colors.bg, colors.text,
              )}>
                {meta.etiqueta}
              </span>
            </div>
            <h3 className={clsx(DesignTokens.typography.pageTitle, 'mt-1')}>{item.titulo}</h3>
          </div>
        </div>

        {/* Descrição */}
        <div className="rounded-xl bg-zinc-50 p-4 ring-1 ring-zinc-200/80">
          <p className={clsx(DesignTokens.typography.bodySecondary, 'whitespace-pre-wrap leading-relaxed')}>
            {item.resumo || 'Sem descrição.'}
          </p>
        </div>

        {/* Metadados */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl bg-zinc-50 px-4 py-3 ring-1 ring-zinc-200/80">
            <Calendar className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
            <div className="min-w-0">
              <p className={clsx(DesignTokens.typography.sectionSubtitle, '!text-zinc-400')}>Atualizado em</p>
              <p className={clsx(DesignTokens.typography.label, '!text-zinc-900 mt-0.5')}>
                {formatDate(item.atualizadoEm)}
              </p>
            </div>
          </div>

          {item.tags.length > 0 && (
            <div className="flex items-start gap-3 rounded-xl bg-zinc-50 px-4 py-3 ring-1 ring-zinc-200/80">
              <Tag className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
              <div className="min-w-0">
                <p className={clsx(DesignTokens.typography.sectionSubtitle, '!text-zinc-400')}>Tags</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {item.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-zinc-700 shadow-sm ring-1 ring-zinc-200"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Link de acesso */}
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className={clsx(
              DesignTokens.button.primary,
              'w-full justify-center gap-2.5 py-3 text-sm',
            )}
          >
            <ExternalLink className="h-4 w-4" aria-hidden />
            Acessar {meta.etiqueta.toLowerCase()}
          </a>
        ) : (
          <div className="rounded-xl bg-zinc-100 px-4 py-3 text-center">
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.muted)}>
              Nenhum link cadastrado para este material.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ──────────────────────────── Form helpers ──────────────────────────── */

const emptyForm = (): {
  categoria: ConhecimentoCategoria;
  titulo: string;
  resumo: string;
  url: string;
  tags: string;
} => ({
  categoria: 'guia',
  titulo: '',
  resumo: '',
  url: '',
  tags: '',
});

/* ──────────────────────────── Page ──────────────────────────── */

export function BaseConhecimentoPage() {
  const { user } = useAuthGuard();
  const podeEditar = canManageMateriais(user);
  const [items, setItems] = useState<ConhecimentoMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtro, setFiltro] = useState<FiltroId>('todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [removeTarget, setRemoveTarget] = useState<ConhecimentoMaterial | null>(null);
  const [viewItem, setViewItem] = useState<ConhecimentoMaterial | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    knowledgeService
      .listar()
      .then((data) => {
        if (!cancelled) setItems(data.map(toConhecimento));
      })
      .catch(() => {
        if (!cancelled) toast.error('Erro ao carregar materiais');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const filtrados = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = [...items];
    if (filtro !== 'todos') {
      list = list.filter((x) => x.categoria === filtro);
    }
    if (!q) return list;
    return list.filter(
      (c) =>
        c.titulo.toLowerCase().includes(q) ||
        c.resumo.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q)) ||
        SECAO_META[c.categoria].titulo.toLowerCase().includes(q) ||
        SECAO_META[c.categoria].etiqueta.toLowerCase().includes(q),
    );
  }, [items, search, filtro]);

  const porCategoria = useMemo(() => {
    const map: Record<ConhecimentoCategoria, ConhecimentoMaterial[]> = {
      guia: [],
      gravacao: [],
      pdf: [],
      link: [],
    };
    for (const m of filtrados) {
      map[m.categoria].push(m);
    }
    return map;
  }, [filtrados]);

  const categoriasOrdenadas = useMemo(
    () =>
      (Object.keys(SECAO_META) as ConhecimentoCategoria[]).sort(
        (a, b) => SECAO_META[a].ordem - SECAO_META[b].ordem,
      ),
    [],
  );

  const confirmRemove = useCallback(async () => {
    if (!removeTarget) return;
    const titulo = removeTarget.titulo;
    try {
      await knowledgeService.excluir(removeTarget.id);
      setItems((prev) => prev.filter((x) => x.id !== removeTarget.id));
      toast.success(`"${titulo}" removido.`);
    } catch {
      toast.error('Erro ao remover material');
    }
    setRemoveTarget(null);
  }, [removeTarget]);

  const openModal = () => {
    setForm(emptyForm());
    setModalOpen(true);
  };

  const salvarNovo = async () => {
    const titulo = form.titulo.trim();
    const url = form.url.trim();
    if (!titulo) {
      toast.error('Informe o título.');
      return;
    }
    if (!url) {
      toast.error('Informe o link ou URL do arquivo.');
      return;
    }
    setSaving(true);
    try {
      const created = await knowledgeService.criar({
        categoria: form.categoria,
        titulo,
        resumo: form.resumo.trim() || 'Sem descrição.',
        url,
        tags: parseTags(form.tags),
      });
      setItems((prev) => [toConhecimento(created), ...prev]);
      setModalOpen(false);
      setForm(emptyForm());
      toast.success('Material adicionado.');
    } catch {
      toast.error('Erro ao salvar material');
    } finally {
      setSaving(false);
    }
  };

  const filterOptions = FILTROS.map((f) => ({ id: f.id, label: f.label }));

  const isFiltroCategoriaEspecifica = filtro !== 'todos';

  return (
    <div className={clsx(DesignTokens.spacing.section)}>
      <PageToolbar
        leadingSlot={<TreinamentosSecaoTabs />}
        filters={filterOptions}
        activeFilter={filtro}
        onFilterChange={(id) => setFiltro(id as FiltroId)}
        searchPlaceholder="Buscar por título, descrição ou tag..."
        searchValue={search}
        onSearchChange={setSearch}
        showPrimaryAction={podeEditar}
        primaryActionLabel="Novo material"
        onPrimaryAction={openModal}
        primaryActionIcon={Plus}
      />

      {/* ── Loading state ── */}
      {loading ? (
        <div className={clsx(DesignTokens.card.container, 'flex items-center justify-center py-14')}>
          <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
        </div>
      ) : filtrados.length === 0 ? (
        <div
          className={clsx(
            DesignTokens.card.container,
            'flex flex-col items-center justify-center py-14 text-center',
          )}
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100">
            <Search className="h-6 w-6 text-zinc-400" strokeWidth={1.5} aria-hidden />
          </div>
          <p className={clsx(DesignTokens.typography.label, '!text-zinc-900')}>
            {search.trim()
              ? 'Nenhum resultado'
              : filtro === 'todos'
                ? 'Nenhum material na base ainda'
                : `Nenhum material em "${FILTROS.find((f) => f.id === filtro)?.label ?? filtro}"`}
          </p>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 max-w-sm')}>
            {search.trim()
              ? `Não encontramos materiais para "${search.trim()}". Tente outros termos.`
              : 'Adicione guias, gravações, PDFs ou links para criar a base de conhecimento.'}
          </p>
          {podeEditar && !search.trim() && (
            <button type="button" onClick={openModal} className={clsx(DesignTokens.button.primary, 'mt-5')}>
              <Plus className="h-4 w-4" aria-hidden />
              Adicionar material
            </button>
          )}
        </div>
      ) : isFiltroCategoriaEspecifica ? (
        /* ── Vista filtrada: tudo expandido sem collapse ── */
        <div
          className={clsx(
            'overflow-hidden rounded-2xl ring-1 ring-zinc-200/80',
            DesignTokens.animation.transition,
          )}
        >
          <div className="flex items-center gap-3.5 border-b border-zinc-100 bg-zinc-50/80 px-5 py-3">
            {(() => {
              const CatIcon = categoriaIcon[filtro as ConhecimentoCategoria];
              const colors = ICON_COLORS[filtro as ConhecimentoCategoria];
              const meta = SECAO_META[filtro as ConhecimentoCategoria];
              return (
                <>
                  <span
                    className={clsx(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm',
                      colors.bg, colors.text,
                    )}
                    aria-hidden
                  >
                    <CatIcon className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className={clsx(DesignTokens.typography.sectionTitle)}>
                      {meta.titulo}
                    </h3>
                    <p className={clsx(DesignTokens.typography.bodySmall)}>
                      {meta.descricao}
                    </p>
                  </div>
                  <span className={clsx(
                    'rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums',
                    colors.bg, colors.text,
                  )}>
                    {filtrados.length}
                  </span>
                </>
              );
            })()}
          </div>
          <div className="divide-y divide-zinc-100/80 bg-white px-2 py-1">
            {filtrados.map((item) => (
              <MaterialRow
                key={item.id}
                item={item}
                podeEditar={podeEditar}
                onRequestRemove={setRemoveTarget}
                onView={setViewItem}
              />
            ))}
          </div>
        </div>
      ) : (
        /* ── Vista "Todos": agrupado com seções colapsáveis ── */
        <div className="space-y-3">
          {categoriasOrdenadas.map((cat) => (
            <SecaoCategoria
              key={cat}
              cat={cat}
              lista={porCategoria[cat]}
              podeEditar={podeEditar}
              onRequestRemove={setRemoveTarget}
              onView={setViewItem}
              defaultOpen={porCategoria[cat].length <= 5}
            />
          ))}
        </div>
      )}

      {/* ── Modal visualização ── */}
      <VisualizarMaterialModal
        item={viewItem}
        open={!!viewItem}
        onClose={() => setViewItem(null)}
      />

      {/* ── Modal novo material ── */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Novo material"
        className="w-full max-w-lg"
      >
        <div className="-mx-1 px-1">
          <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'mb-4')}>
            Escolha o tipo e preencha o link (URL do PDF, da gravação, do guia ou site externo).
          </p>

          <div className="mb-4">
            <p className={clsx(DesignTokens.typography.label, 'mb-2')}>Tipo de material</p>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'guia' as const, label: 'Guia', Icon: BookMarked },
                  { id: 'gravacao' as const, label: 'Vídeo', Icon: Video },
                  { id: 'pdf' as const, label: 'PDF', Icon: FileText },
                  { id: 'link' as const, label: 'Link', Icon: ExternalLink },
                ] as const
              ).map(({ id, label, Icon }) => {
                const on = form.categoria === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, categoria: id }))}
                    className={clsx(
                      'flex flex-col items-center gap-1 rounded-xl px-1.5 py-2.5 text-center shadow-sm',
                      DesignTokens.animation.transition,
                      'text-xs font-semibold',
                      on
                        ? clsx(DesignTokens.bg.dark, DesignTokens.text.white, 'shadow-md')
                        : clsx(
                            'bg-zinc-50 text-zinc-700 ring-1 ring-zinc-200/80',
                            'hover:bg-zinc-100 hover:shadow-md',
                          ),
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-90" strokeWidth={2} aria-hidden />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className={clsx(DesignTokens.typography.label)}>Título</label>
              <input
                type="text"
                value={form.titulo}
                onChange={(e) => setForm((f) => ({ ...f, titulo: e.target.value }))}
                placeholder="Ex.: Guia de onboarding Loja Sul"
                className={clsx('mt-1 w-full', DesignTokens.form.control)}
              />
            </div>
            <div>
              <label className={clsx(DesignTokens.typography.label)}>Descrição (opcional)</label>
              <textarea
                value={form.resumo}
                onChange={(e) => setForm((f) => ({ ...f, resumo: e.target.value }))}
                rows={3}
                placeholder="Resumo em uma ou duas linhas."
                className={clsx('mt-1 w-full resize-y', DesignTokens.form.control)}
              />
            </div>
            <div>
              <label className={clsx(DesignTokens.typography.label)}>
                {form.categoria === 'gravacao'
                  ? 'Link da gravação (YouTube, Drive, etc.)'
                  : form.categoria === 'pdf'
                    ? 'URL do PDF ou arquivo'
                    : form.categoria === 'guia'
                      ? 'URL do guia (Notion, Confluence, Google Docs…)'
                      : 'URL do site ou recurso'}
              </label>
              <input
                type="url"
                value={form.url}
                onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                placeholder="https://..."
                className={clsx('mt-1 w-full', DesignTokens.form.control)}
              />
            </div>
            <div>
              <label className={clsx(DesignTokens.typography.label)}>Tags (opcional)</label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                placeholder="Separadas por vírgula: Inovação, Lojas"
                className={clsx('mt-1 w-full', DesignTokens.form.control)}
              />
            </div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3 border-t border-zinc-200/90 pt-4">
          <button type="button" onClick={() => setModalOpen(false)} className={clsx(DesignTokens.button.secondary)}>
            Cancelar
          </button>
          <button type="button" onClick={salvarNovo} disabled={saving} className={clsx(DesignTokens.button.primary, 'disabled:opacity-50')}>
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        title="Remover material?"
        message={
          removeTarget
            ? `"${removeTarget.titulo}" será removido da base de conhecimento (dados locais do navegador).`
            : ''
        }
        confirmLabel="Remover"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={confirmRemove}
      />
    </div>
  );
}
