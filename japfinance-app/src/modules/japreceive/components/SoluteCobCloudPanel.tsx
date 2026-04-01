import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { SoluteListPage } from '../../../services/japreceive/types';
import { LoadingView } from '../../../components/ui/LoadingView';
import { jappaySurfaceCard, jappaySelect } from '../../jappay/jappayUi';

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

interface SoluteCobCloudPanelProps {
  onBack: () => void;
  hideInlineBack?: boolean;
  /** Dentro do painel admin: sem segunda barra PageToolbar — controles ficam no painel abaixo das abas principais. */
  embedded?: boolean;
}

export function SoluteCobCloudPanel({ onBack: _onBack, hideInlineBack: _hideInlineBack, embedded = true }: SoluteCobCloudPanelProps) {
  const [clients, setClients] = useState<{ key: string; label: string }[]>([]);
  const [client, setClient] = useState<string>('japura');
  const [tab, setTab] = useState<SoluteTab>('titulos');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<SoluteListPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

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

  const canNext = (data?.query.length ?? 0) >= PAGE_SIZE;
  const canPrev = page > 0;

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
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-japhub-gray-medium/12 bg-white/60 p-0.5">
            {TAB_FILTERS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  setPage(0);
                }}
                className={tab === id ? pillActive : pillInactive}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:max-w-xs sm:flex-row sm:items-center sm:gap-2">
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
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-japhub-gray-medium"
                  strokeWidth={2}
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filtrar nesta página…"
                  className={clsx(
                    DesignTokens.typography.body,
                    'h-9 w-full rounded-lg border border-japhub-gray-medium/20 bg-white py-2 pl-8 pr-3 text-sm text-japhub-black',
                    'placeholder:text-japhub-gray-medium/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20'
                  )}
                />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                disabled={!canPrev || loading}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className={clsx(
                  DesignTokens.projectTab.pill,
                  DesignTokens.projectTab.pillInactive,
                  'h-9 gap-1 px-3 disabled:pointer-events-none disabled:opacity-40'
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
                  'h-9 gap-1 px-3 disabled:pointer-events-none disabled:opacity-40'
                )}
              >
                <span className="hidden sm:inline">Próxima</span>
                <ChevronRight className="h-4 w-4 shrink-0" strokeWidth={2} />
              </button>
            </div>
          </div>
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
        <SoluteTable tab={tab} rows={filteredRows} />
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

function SoluteTable({ tab, rows }: { tab: SoluteTab; rows: unknown[] }) {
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
            <th className={TH}>Título</th>
            <th className={TH}>Devedor</th>
            <th className={TH}>Vencimento</th>
            <th className={clsx(TH, 'text-right')}>Valor</th>
            <th className={TH}>Status</th>
          </>
        )}
        {tab === 'devedores' && (
          <>
            <th className={TH}>Razão social</th>
            <th className={TH}>Documento</th>
            <th className={TH}>Processo</th>
            <th className={TH}>Status</th>
          </>
        )}
        {tab === 'ocorrencias' && (
          <>
            <th className={TH}>Data</th>
            <th className={TH}>Tabulação</th>
            <th className={TH}>Devedor</th>
            <th className={TH}>Histórico</th>
          </>
        )}
        {tab === 'devolucoes' && (
          <>
            <th className={TH}>Data</th>
            <th className={TH}>Motivo</th>
            <th className={TH}>Devedor</th>
            <th className={clsx(TH, 'text-center')}>Títulos</th>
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
