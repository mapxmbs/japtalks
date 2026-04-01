import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Filter, Search } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { SoluteListPage } from '../../../services/japreceive/types';
import { LoadingView } from '../../../components/ui/LoadingView';
import { jappaySurfaceCard, jappaySelect, jappayToolbarIconClass } from '../../jappay/jappayUi';

type SoluteTab = 'titulos' | 'devedores' | 'ocorrencias' | 'devolucoes';

const PAGE_SIZE = 50;

const TAB_FILTERS = [
  { id: 'titulos' as const, label: 'Títulos' },
  { id: 'devedores' as const, label: 'Devedores' },
  { id: 'ocorrencias' as const, label: 'Ocorrências' },
  { id: 'devolucoes' as const, label: 'Devoluções' },
];

const TH =
  'px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-600 whitespace-nowrap';
const TD = 'px-3 py-2 text-sm text-japhub-black';
const TD_MUTED = 'px-3 py-2 text-sm text-japhub-gray-medium';

function formatMoney(n: unknown): string {
  const v = typeof n === 'number' && Number.isFinite(n) ? n : 0;
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

function asRec(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
}

function num(v: unknown): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const n = parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : 0;
}

/** Comparação base asc; o caller inverte com sortDir. */
function compareSoluteRow(tab: SoluteTab, a: unknown, b: unknown, key: string): number {
  const ra = asRec(a);
  const rb = asRec(b);
  const da = asRec(ra.devedor);
  const db = asRec(rb.devedor);
  switch (tab) {
    case 'titulos':
      switch (key) {
        case 'numero_titulo':
          return String(ra.numero_titulo ?? '').localeCompare(String(rb.numero_titulo ?? ''), 'pt-BR');
        case 'devedor':
          return String(da.razao_social ?? '').localeCompare(String(db.razao_social ?? ''), 'pt-BR');
        case 'vencimento':
          return String(ra.vencimento ?? '').localeCompare(String(rb.vencimento ?? ''));
        case 'valor':
          return num(ra.valor) - num(rb.valor);
        case 'status':
          return String(ra.status ?? '').localeCompare(String(rb.status ?? ''), 'pt-BR');
        default:
          return 0;
      }
    case 'devedores':
      switch (key) {
        case 'razao_social':
          return String(ra.razao_social ?? '').localeCompare(String(rb.razao_social ?? ''), 'pt-BR');
        case 'documento':
          return String(ra.documento ?? '').localeCompare(String(rb.documento ?? ''), 'pt-BR');
        case 'processo':
          return String(ra.processo ?? '').localeCompare(String(rb.processo ?? ''), 'pt-BR');
        case 'status_processo':
          return String(ra.status_processo ?? '').localeCompare(String(rb.status_processo ?? ''), 'pt-BR');
        default:
          return 0;
      }
    case 'ocorrencias':
      switch (key) {
        case 'data_ocorrencia': {
          const sa = `${ra.data_ocorrencia ?? ''} ${ra.hora_ocorrencia ?? ''}`.trim();
          const sb = `${rb.data_ocorrencia ?? ''} ${rb.hora_ocorrencia ?? ''}`.trim();
          return sa.localeCompare(sb);
        }
        case 'tabulacao':
          return String(ra.tabulacao ?? '').localeCompare(String(rb.tabulacao ?? ''), 'pt-BR');
        case 'devedor':
          return String(da.razao_social ?? '').localeCompare(String(db.razao_social ?? ''), 'pt-BR');
        case 'historico':
          return String(ra.historico ?? '').localeCompare(String(rb.historico ?? ''), 'pt-BR');
        default:
          return 0;
      }
    case 'devolucoes':
      switch (key) {
        case 'data_devolucao':
          return String(ra.data_devolucao ?? '').localeCompare(String(rb.data_devolucao ?? ''));
        case 'motivo':
          return String(ra.motivo ?? '').localeCompare(String(rb.motivo ?? ''), 'pt-BR');
        case 'devedor':
          return String(da.razao_social ?? '').localeCompare(String(db.razao_social ?? ''), 'pt-BR');
        case 'qtd_titulos': {
          const na = Array.isArray(ra.titulos) ? ra.titulos.length : 0;
          const nb = Array.isArray(rb.titulos) ? rb.titulos.length : 0;
          return na - nb;
        }
        default:
          return 0;
      }
    default:
      return 0;
  }
}

function SortTh({
  label,
  sk,
  currentKey,
  dir,
  onSort,
  align,
}: {
  label: string;
  sk: string;
  currentKey: string | null;
  dir: 'asc' | 'desc';
  onSort: (k: string) => void;
  align?: 'left' | 'right' | 'center';
}) {
  const active = currentKey === sk;
  return (
    <th
      className={clsx(
        TH,
        align === 'right' && 'text-right',
        align === 'center' && 'text-center',
        'cursor-pointer select-none hover:text-zinc-900 transition-colors'
      )}
      onClick={() => onSort(sk)}
    >
      <span
        className={clsx(
          'inline-flex items-center gap-1',
          align === 'right' && 'justify-end w-full',
          align === 'center' && 'justify-center w-full'
        )}
      >
        {label}
        {active ? (
          dir === 'asc' ? (
            <ArrowUp className="w-3 h-3 shrink-0" />
          ) : (
            <ArrowDown className="w-3 h-3 shrink-0" />
          )
        ) : (
          <ArrowUpDown className="w-3 h-3 shrink-0 opacity-30" />
        )}
      </span>
    </th>
  );
}

interface SoluteCobCloudPanelProps {
  onBack: () => void;
  hideInlineBack?: boolean;
  /** Dentro do painel admin: sem segunda barra PageToolbar — controles ficam no painel abaixo das abas principais. */
  embedded?: boolean;
  /** Busca e lupa na PageToolbar do admin — não renderiza Filtros/lupa no card. */
  toolbarSearch?: string;
  onToolbarSearchChange?: (value: string) => void;
}

export function SoluteCobCloudPanel({
  onBack: _onBack,
  hideInlineBack: _hideInlineBack,
  embedded = true,
  toolbarSearch,
  onToolbarSearchChange,
}: SoluteCobCloudPanelProps) {
  const toolbarControlled = Boolean(embedded && onToolbarSearchChange);
  const [clients, setClients] = useState<{ key: string; label: string }[]>([]);
  const [client, setClient] = useState<string>('japura');
  const [tab, setTab] = useState<SoluteTab>('titulos');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<SoluteListPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [internalSearch, setInternalSearch] = useState('');
  const search = toolbarControlled ? (toolbarSearch ?? '') : internalSearch;
  const setSearchValue = useCallback(
    (v: string) => {
      if (toolbarControlled) onToolbarSearchChange?.(v);
      else setInternalSearch(v);
    },
    [toolbarControlled, onToolbarSearchChange]
  );

  const [filtersPanelOpen, setFiltersPanelOpen] = useState(false);
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const pillInactive = clsx(
    'rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
    'text-japhub-gray-dark hover:bg-white/90'
  );
  const pillActive = 'rounded-md px-2.5 py-1.5 text-xs font-medium bg-japhub-gray-dark text-white shadow-sm';

  useEffect(() => {
    let cancelled = false;
    japreceiveApi
      .getSoluteClients()
      .then((list) => {
        if (cancelled) return;
        setClients(list);
        if (list.length > 0) {
          setClient((prev) => (list.some((c) => c.key === prev) ? prev : list[0].key));
        } else {
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setClients([]);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadPage = useCallback(async () => {
    if (clients.length === 0) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const params = { client, page, limit: PAGE_SIZE };
    try {
      let res: SoluteListPage | null = null;
      if (tab === 'titulos') res = await japreceiveApi.getSoluteTitulos(params);
      else if (tab === 'devedores') res = await japreceiveApi.getSoluteDevedores(params);
      else if (tab === 'ocorrencias') res = await japreceiveApi.getSoluteOcorrencias(params);
      else res = await japreceiveApi.getSoluteDevolucoes(params);
      setData(res);
    } catch (e: unknown) {
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
          : null;
      setError(msg || (e instanceof Error ? e.message : 'Erro ao carregar dados Solute.'));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [client, page, tab, clients.length]);

  useEffect(() => {
    if (clients.length === 0) return;
    loadPage();
  }, [clients.length, loadPage]);

  useEffect(() => {
    setSortKey(null);
    setSortDir('asc');
  }, [tab]);

  useEffect(() => {
    if (toolbarControlled) return;
    if (search.trim()) setSearchExpanded(true);
  }, [search, toolbarControlled]);

  useEffect(() => {
    if (toolbarControlled) return;
    if (!searchExpanded) return;
    const t = setTimeout(() => searchInputRef.current?.focus(), 0);
    return () => clearTimeout(t);
  }, [searchExpanded, toolbarControlled]);

  useEffect(() => {
    if (toolbarControlled) return;
    if (!searchExpanded) return;
    const onDoc = (event: MouseEvent) => {
      if (searchWrapRef.current?.contains(event.target as Node)) return;
      if (!search.trim()) setSearchExpanded(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [searchExpanded, search, toolbarControlled]);

  const handleSort = useCallback(
    (key: string) => {
      if (sortKey !== key) {
        setSortKey(key);
        setSortDir('asc');
      } else if (sortDir === 'asc') {
        setSortDir('desc');
      } else {
        setSortKey(null);
        setSortDir('asc');
      }
    },
    [sortKey, sortDir]
  );

  const filteredRows = useMemo(() => {
    const rows = data?.query ?? [];
    if (!search.trim()) return rows;
    const term = search.toLowerCase();
    return rows.filter((row) => {
      const r = asRec(row);
      const d = asRec(r.devedor);
      return (
        String(r.numero_titulo ?? '').toLowerCase().includes(term) ||
        String(d.razao_social ?? '').toLowerCase().includes(term) ||
        String(r.documento ?? '').toLowerCase().includes(term) ||
        String(r.status ?? '').toLowerCase().includes(term) ||
        String(r.tabulacao ?? '').toLowerCase().includes(term) ||
        String(r.historico ?? '').toLowerCase().includes(term) ||
        String(r.motivo ?? '').toLowerCase().includes(term) ||
        String(r.status_processo ?? '').toLowerCase().includes(term)
      );
    });
  }, [data?.query, search]);

  const sortedRows = useMemo(() => {
    if (!sortKey) return filteredRows;
    const copy = [...filteredRows];
    copy.sort((a, b) => {
      const c = compareSoluteRow(tab, a, b, sortKey);
      return sortDir === 'desc' ? -c : c;
    });
    return copy;
  }, [filteredRows, sortKey, sortDir, tab]);

  const canNext = (data?.query.length ?? 0) >= PAGE_SIZE;
  const canPrev = page > 0;
  const filterTextActive = Boolean(search.trim());
  const barClass = 'h-10 flex items-center';

  const emptyClientsBanner =
    clients.length === 0 ? (
      <div className="rounded-xl border border-warning-200 bg-gradient-to-r from-warning-50 to-amber-50/60 p-4 text-sm text-warning-950 shadow-sm">
        <p className="font-semibold text-japhub-black">Integração Solute indisponível</p>
        <p className="mt-1 text-xs leading-relaxed text-japhub-gray-dark sm:text-sm">
          Nenhum cliente CobCloud configurado. No backend, defina{' '}
          <code className="rounded bg-white/80 px-1 py-0.5 text-[11px] font-mono text-japhub-black">
            SOLUTE_TOKEN_COMPANY
          </code>{' '}
          e pelo menos um{' '}
          <code className="rounded bg-white/80 px-1 py-0.5 text-[11px] font-mono text-japhub-black">
            SOLUTE_TOKEN_CLIENT_*
          </code>
          . Em desenvolvimento sem tokens, o mock automático também habilita esta aba.
        </p>
      </div>
    ) : null;

  const errorBanner =
    error && clients.length > 0 ? (
      <div className="rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-800">{error}</div>
    ) : null;

  const controlStrip =
    clients.length > 0 ? (
      <div className={clsx(jappaySurfaceCard, 'overflow-hidden')}>
        <div className="flex flex-col gap-3 border-b border-japhub-gray-medium/10 bg-japhub-gray-light/35 px-3 py-3 sm:px-4">
          {!toolbarControlled ? (
            <>
              <div className="flex min-h-10 w-full min-w-0 flex-nowrap items-center gap-2">
                <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:thin]">
                  <div className="flex w-max min-w-0 max-w-full flex-nowrap items-center gap-1 rounded-lg border border-japhub-gray-medium/12 bg-white/60 p-0.5">
                    {TAB_FILTERS.map(({ id, label }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setTab(id);
                          setPage(0);
                        }}
                        className={clsx(tab === id ? pillActive : pillInactive, 'shrink-0 whitespace-nowrap')}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div
                  className={clsx(
                    'flex min-h-10 shrink-0 items-center border-l border-zinc-200/90 pl-2 sm:pl-3',
                    DesignTokens.spacing.gapSmall
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setFiltersPanelOpen((p) => !p)}
                    className={clsx(
                      DesignTokens.projectTab.pill,
                      filtersPanelOpen || filterTextActive
                        ? DesignTokens.projectTab.pillActive
                        : DesignTokens.projectTab.pillInactive,
                      'h-10 gap-1.5 px-3'
                    )}
                    title="Filtros nesta página"
                    aria-expanded={filtersPanelOpen}
                  >
                    <Filter className={jappayToolbarIconClass} strokeWidth={2} />
                    <span className="hidden sm:inline">Filtros</span>
                    {filterTextActive ? (
                      <span
                        className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white bg-white/20"
                        aria-hidden
                      >
                        ·
                      </span>
                    ) : null}
                  </button>
                  <div className="relative flex-shrink-0" ref={searchWrapRef}>
                    {!searchExpanded ? (
                      <button
                        type="button"
                        onClick={() => setSearchExpanded(true)}
                        className={DesignTokens.projectTab.iconBtn}
                        title="Buscar nesta página"
                        aria-label="Buscar nesta página"
                      >
                        <Search className="h-4 w-4 shrink-0" strokeWidth={2} />
                      </button>
                    ) : (
                      <div
                        className={clsx(
                          'flex items-center',
                          DesignTokens.border.radiusSmall,
                          DesignTokens.bg.secondary,
                          'border-0 pl-3 pr-2',
                          barClass,
                          'min-w-[200px]'
                        )}
                      >
                        <Search className={clsx('mr-2 h-4 w-4 shrink-0', DesignTokens.text.tertiary)} strokeWidth={2} />
                        <input
                          ref={searchInputRef}
                          type="text"
                          placeholder="Buscar nesta página…"
                          value={search}
                          onChange={(e) => setSearchValue(e.target.value)}
                          onBlur={() => {
                            if (!search.trim()) setSearchExpanded(false);
                          }}
                          className={clsx(
                            'h-full min-h-0 min-w-0 w-full flex-1 bg-transparent py-0 outline-none',
                            DesignTokens.typography.bodySmall,
                            DesignTokens.text.primary,
                            'placeholder:text-zinc-400'
                          )}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="min-w-0 overflow-x-auto [scrollbar-width:thin]">
              <div className="flex w-max min-w-0 max-w-full flex-nowrap items-center gap-1 rounded-lg border border-japhub-gray-medium/12 bg-white/60 p-0.5">
                {TAB_FILTERS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setTab(id);
                      setPage(0);
                    }}
                    className={clsx(tab === id ? pillActive : pillInactive, 'shrink-0 whitespace-nowrap')}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {/* Carteira + paginação */}
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="solute-client">
              Carteira
            </label>
            <select
              id="solute-client"
              value={client}
              onChange={(e) => {
                setClient(e.target.value);
                setPage(0);
              }}
              className={clsx(jappaySelect, 'min-w-[10rem] shrink-0')}
            >
              {clients.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
            <div className="flex flex-1" aria-hidden />
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={!canPrev || loading}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className={clsx(
                  DesignTokens.projectTab.pill,
                  DesignTokens.projectTab.pillInactive,
                  'h-10 gap-1 px-3 disabled:pointer-events-none disabled:opacity-40'
                )}
              >
                <ChevronLeft className="h-4 w-4 shrink-0" strokeWidth={2} />
                <span className="hidden sm:inline">Anterior</span>
              </button>
              <button
                type="button"
                disabled={!canNext || loading}
                onClick={() => setPage((p) => p + 1)}
                className={clsx(
                  DesignTokens.projectTab.pill,
                  DesignTokens.projectTab.pillInactive,
                  'h-10 gap-1 px-3 disabled:pointer-events-none disabled:opacity-40'
                )}
              >
                <span className="hidden sm:inline">Próxima</span>
                <ChevronRight className="h-4 w-4 shrink-0" strokeWidth={2} />
              </button>
            </div>
          </div>
          {!toolbarControlled && filtersPanelOpen ? (
            <div className="rounded-lg border border-japhub-gray-medium/15 bg-white px-3 py-3 sm:px-4">
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">Filtrar linhas desta página</p>
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[min(100%,240px)] flex-1">
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearchValue(e.target.value)}
                    placeholder="Texto em título, devedor, documento, status…"
                    className={clsx(
                      DesignTokens.typography.body,
                      'h-10 w-full rounded-lg border border-japhub-gray-medium/20 bg-japhub-gray-light/40 px-3 text-sm text-japhub-black',
                      'placeholder:text-japhub-gray-medium/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20'
                    )}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setSearchValue('')}
                  className={clsx(
                    DesignTokens.projectTab.pill,
                    DesignTokens.projectTab.pillInactive,
                    'h-10 px-3 text-xs font-medium'
                  )}
                >
                  Limpar
                </button>
              </div>
            </div>
          ) : null}
        </div>
        {data ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-japhub-gray-medium/8 bg-white px-3 py-2 text-xs text-japhub-gray-medium sm:px-4">
            <span>
              Página <strong className="text-japhub-black">{page + 1}</strong>
              {search.trim() ? (
                <>
                  {' '}
                  · <strong className="text-japhub-black">{filteredRows.length}</strong> de{' '}
                  <strong className="text-japhub-black">{data.query.length}</strong> linhas (filtro local)
                </>
              ) : (
                <>
                  {' '}
                  · até <strong className="text-japhub-black">{data.query.length}</strong> registros
                </>
              )}
            </span>
            <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-900">
              CobCloud / Solute
            </span>
          </div>
        ) : null}
      </div>
    ) : null;

  const tableShell =
    clients.length === 0 ? null : loading ? (
      <div className={clsx(jappaySurfaceCard, 'p-10')}>
        <LoadingView inline />
      </div>
    ) : (
      <div className="overflow-x-auto rounded-xl border border-japhub-gray-medium/15 bg-white shadow-sm">
        <SoluteTable tab={tab} rows={sortedRows} sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
      </div>
    );

  const inner = (
    <div className={clsx('min-w-0 space-y-3', embedded && 'pb-6')}>
      {emptyClientsBanner}
      {errorBanner}
      {controlStrip}
      {tableShell}
    </div>
  );

  if (!embedded) {
    return <div className="animate-fade-in antialiased">{inner}</div>;
  }

  return inner;
}

function SoluteTable({
  tab,
  rows,
  sortKey,
  sortDir,
  onSort,
}: {
  tab: SoluteTab;
  rows: unknown[];
  sortKey: string | null;
  sortDir: 'asc' | 'desc';
  onSort: (k: string) => void;
}) {
  if (rows.length === 0) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm text-japhub-gray-medium">Nenhum registro nesta página.</p>
      </div>
    );
  }

  const thead = (
    <thead>
      <tr className="border-b border-zinc-300 bg-zinc-200/80">
        {tab === 'titulos' && (
          <>
            <SortTh label="Título" sk="numero_titulo" currentKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortTh label="Devedor" sk="devedor" currentKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortTh label="Vencimento" sk="vencimento" currentKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortTh label="Valor" sk="valor" currentKey={sortKey} dir={sortDir} onSort={onSort} align="right" />
            <SortTh label="Status" sk="status" currentKey={sortKey} dir={sortDir} onSort={onSort} />
          </>
        )}
        {tab === 'devedores' && (
          <>
            <SortTh label="Razão social" sk="razao_social" currentKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortTh label="Documento" sk="documento" currentKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortTh label="Processo" sk="processo" currentKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortTh label="Status" sk="status_processo" currentKey={sortKey} dir={sortDir} onSort={onSort} />
          </>
        )}
        {tab === 'ocorrencias' && (
          <>
            <SortTh label="Data" sk="data_ocorrencia" currentKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortTh label="Tabulação" sk="tabulacao" currentKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortTh label="Devedor" sk="devedor" currentKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortTh label="Histórico" sk="historico" currentKey={sortKey} dir={sortDir} onSort={onSort} />
          </>
        )}
        {tab === 'devolucoes' && (
          <>
            <SortTh label="Data" sk="data_devolucao" currentKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortTh label="Motivo" sk="motivo" currentKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortTh label="Devedor" sk="devedor" currentKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortTh label="Títulos" sk="qtd_titulos" currentKey={sortKey} dir={sortDir} onSort={onSort} align="center" />
          </>
        )}
      </tr>
    </thead>
  );

  if (tab === 'titulos') {
    return (
      <table className="w-full min-w-[720px] text-left">
        {thead}
        <tbody className="divide-y divide-japhub-gray-light">
          {rows.map((row, i) => {
            const r = asRec(row);
            const d = asRec(r.devedor);
            return (
              <tr key={String(r.id_titulo ?? i)} className="bg-white even:bg-japhub-gray-light/35">
                <td className={clsx(TD, 'font-medium')}>{String(r.numero_titulo ?? '—')}</td>
                <td className={clsx(TD_MUTED, 'max-w-[220px] truncate')} title={String(d.razao_social ?? '')}>
                  {String(d.razao_social ?? '—')}
                </td>
                <td className={TD}>{String(r.vencimento ?? '—')}</td>
                <td className={clsx(TD, 'text-right font-medium tabular-nums')}>{formatMoney(r.valor)}</td>
                <td className={TD_MUTED}>{String(r.status ?? '—')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  if (tab === 'devedores') {
    return (
      <table className="w-full min-w-[640px] text-left">
        {thead}
        <tbody className="divide-y divide-japhub-gray-light">
          {rows.map((row, i) => {
            const r = asRec(row);
            return (
              <tr key={String(r.id_devedor ?? i)} className="bg-white even:bg-japhub-gray-light/35">
                <td className={clsx(TD, 'max-w-[280px] truncate font-medium')} title={String(r.razao_social ?? '')}>
                  {String(r.razao_social ?? '—')}
                </td>
                <td className={clsx(TD, 'font-sans tabular-nums')}>{String(r.documento ?? '—')}</td>
                <td className={TD_MUTED}>{String(r.processo ?? '—')}</td>
                <td className={TD_MUTED}>{String(r.status_processo ?? '—')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  if (tab === 'ocorrencias') {
    return (
      <table className="w-full min-w-[720px] text-left">
        {thead}
        <tbody className="divide-y divide-japhub-gray-light">
          {rows.map((row, i) => {
            const r = asRec(row);
            const d = asRec(r.devedor);
            const hist = String(r.historico ?? '').slice(0, 120);
            return (
              <tr key={String(r.id_ocorrencia ?? i)} className="align-top bg-white even:bg-japhub-gray-light/35">
                <td className={clsx(TD, 'whitespace-nowrap')}>
                  {String(r.data_ocorrencia ?? '—')} {String(r.hora_ocorrencia ?? '')}
                </td>
                <td className={clsx(TD_MUTED, 'max-w-[200px]')}>{String(r.tabulacao ?? '—')}</td>
                <td className={clsx(TD, 'max-w-[180px] truncate')}>{String(d.razao_social ?? '—')}</td>
                <td className={clsx(TD_MUTED, 'max-w-[320px]')} title={String(r.historico ?? '')}>
                  {hist}
                  {String(r.historico ?? '').length > 120 ? '…' : ''}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  return (
    <table className="w-full min-w-[640px] text-left">
      {thead}
      <tbody className="divide-y divide-japhub-gray-light">
        {rows.map((row, i) => {
          const r = asRec(row);
          const d = asRec(r.devedor);
          const titulos = Array.isArray(r.titulos) ? r.titulos.length : 0;
          return (
            <tr key={String(r.id_devolucao ?? i)} className="bg-white even:bg-japhub-gray-light/35">
              <td className={clsx(TD, 'whitespace-nowrap')}>{String(r.data_devolucao ?? '—')}</td>
              <td className={clsx(TD_MUTED, 'max-w-[260px]')}>{String(r.motivo ?? '—')}</td>
              <td className={clsx(TD, 'max-w-[200px] truncate')}>{String(d.razao_social ?? '—')}</td>
              <td className={clsx(TD, 'text-center tabular-nums')}>{titulos}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
