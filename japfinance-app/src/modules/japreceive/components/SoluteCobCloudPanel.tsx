import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PageToolbar } from '@japhub/shared';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { SoluteClientOption, SoluteListPage } from '../../../services/japreceive/types';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';

type SoluteTab = 'titulos' | 'devedores' | 'ocorrencias' | 'devolucoes';

const PAGE_SIZE = 50;

function formatMoney(n: unknown): string {
  const v = typeof n === 'number' && Number.isFinite(n) ? n : 0;
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

function asRec(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
}

interface SoluteCobCloudPanelProps {
  onBack: () => void;
  /** Quando false, o link “Voltar” do landing não deve aparecer (só subview). */
  hideInlineBack?: boolean;
}

const TAB_FILTERS = [
  { id: 'titulos' as const, label: 'Títulos' },
  { id: 'devedores' as const, label: 'Devedores' },
  { id: 'ocorrencias' as const, label: 'Ocorrências' },
  { id: 'devolucoes' as const, label: 'Devoluções' },
];

export function SoluteCobCloudPanel({ onBack, hideInlineBack = false }: SoluteCobCloudPanelProps) {
  const [clients, setClients] = useState<SoluteClientOption[]>([]);
  const [client, setClient] = useState<string>('japura');
  const [tab, setTab] = useState<SoluteTab>('titulos');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<SoluteListPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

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

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={TAB_FILTERS}
          activeFilter={tab}
          onFilterChange={(id) => {
            setTab(id as SoluteTab);
            setPage(0);
          }}
          searchPlaceholder="Buscar..."
          searchValue={search}
          onSearchChange={setSearch}
          customActions={
            clients.length > 0 ? (
              <select
                value={client}
                onChange={(e) => {
                  setClient(e.target.value);
                  setPage(0);
                }}
                className="h-10 rounded-lg border border-japhub-gray-light bg-white px-3 text-sm text-japhub-gray-dark"
              >
                {clients.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            ) : undefined
          }
          rightActions={
            <>
              <button
                type="button"
                disabled={!canPrev || loading}
                className="flex-shrink-0 h-10 inline-flex items-center gap-1.5 px-3 whitespace-nowrap rounded-lg bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light/50 text-sm font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft className="size-4" />
                Anterior
              </button>
              <button
                type="button"
                disabled={!canNext || loading}
                className="flex-shrink-0 h-10 inline-flex items-center gap-1.5 px-3 whitespace-nowrap rounded-lg bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light/50 text-sm font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none"
                onClick={() => setPage((p) => p + 1)}
              >
                Próxima
                <ChevronRight className="size-4" />
              </button>
            </>
          }
        />
      }
      notice={
        clients.length === 0 ? (
          <div className="rounded-xl border border-warning-200 bg-warning-50 p-4 text-sm text-warning-900">
            Nenhum cliente Solute disponível ou integração inativa. Configure{' '}
            <code className="rounded bg-white/80 px-1">SOLUTE_TOKEN_COMPANY</code> e{' '}
            <code className="rounded bg-white/80 px-1">SOLUTE_TOKEN_CLIENT_*</code> no backend.
          </div>
        ) : error ? (
          <div className="rounded-lg border border-error-200 bg-error-50 p-3 text-sm text-error-800">
            {error}
          </div>
        ) : undefined
      }
      afterMetrics={
        data ? (
          <p className="text-sm text-japhub-gray-medium">
            Página {page + 1} · {search.trim() ? `${filteredRows.length} de ${data.query.length}` : `até ${data.query.length}`} registros nesta página
          </p>
        ) : undefined
      }
    >
      {clients.length === 0 ? null : loading ? (
        <p className="text-sm text-japhub-gray-medium">Carregando…</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-japhub-gray-light bg-white">
          <SoluteTable tab={tab} rows={filteredRows} />
        </div>
      )}
    </JappayPageScaffold>
  );
}

function SoluteTable({ tab, rows }: { tab: SoluteTab; rows: unknown[] }) {
  if (rows.length === 0) {
    return <p className="p-6 text-sm text-japhub-gray-medium">Nenhum registro nesta página.</p>;
  }

  if (tab === 'titulos') {
    return (
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-japhub-gray-light bg-japhub-gray-light/60 text-sm font-semibold uppercase tracking-wide text-japhub-gray-dark">
            <th className="px-4 py-3">Título</th>
            <th className="px-4 py-3">Devedor</th>
            <th className="px-4 py-3">Vencimento</th>
            <th className="px-4 py-3">Valor</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const r = asRec(row);
            const d = asRec(r.devedor);
            return (
              <tr key={String(r.id_titulo ?? i)} className="border-b border-japhub-gray-light last:border-0 even:bg-japhub-gray-light/40">
                <td className="px-4 py-2 font-medium text-japhub-gray-dark">{String(r.numero_titulo ?? '—')}</td>
                <td className="max-w-[220px] truncate px-4 py-2 text-japhub-gray-medium" title={String(d.razao_social ?? '')}>
                  {String(d.razao_social ?? '—')}
                </td>
                <td className="px-4 py-2 text-japhub-gray-dark">{String(r.vencimento ?? '—')}</td>
                <td className="px-4 py-2 font-medium text-japhub-gray-dark">{formatMoney(r.valor)}</td>
                <td className="px-4 py-2 text-japhub-gray-medium">{String(r.status ?? '—')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  if (tab === 'devedores') {
    return (
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-japhub-gray-light bg-japhub-gray-light/60 text-sm font-semibold uppercase tracking-wide text-japhub-gray-dark">
            <th className="px-4 py-3">Razão social</th>
            <th className="px-4 py-3">Documento</th>
            <th className="px-4 py-3">Processo</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const r = asRec(row);
            return (
              <tr key={String(r.id_devedor ?? i)} className="border-b border-japhub-gray-light last:border-0 even:bg-japhub-gray-light/40">
                <td className="max-w-[280px] truncate px-4 py-2 font-medium text-japhub-gray-dark" title={String(r.razao_social ?? '')}>
                  {String(r.razao_social ?? '—')}
                </td>
                <td className="px-4 py-2 font-sans tabular-nums text-sm text-japhub-gray-dark">{String(r.documento ?? '—')}</td>
                <td className="px-4 py-2 text-japhub-gray-medium">{String(r.processo ?? '—')}</td>
                <td className="px-4 py-2 text-japhub-gray-medium">{String(r.status_processo ?? '—')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  if (tab === 'ocorrencias') {
    return (
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-japhub-gray-light bg-japhub-gray-light/60 text-sm font-semibold uppercase tracking-wide text-japhub-gray-dark">
            <th className="px-4 py-3">Data</th>
            <th className="px-4 py-3">Tabulação</th>
            <th className="px-4 py-3">Devedor</th>
            <th className="px-4 py-3">Histórico</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const r = asRec(row);
            const d = asRec(r.devedor);
            const hist = String(r.historico ?? '').slice(0, 120);
            return (
              <tr key={String(r.id_ocorrencia ?? i)} className="border-b border-japhub-gray-light last:border-0 even:bg-japhub-gray-light/40 align-top">
                <td className="whitespace-nowrap px-4 py-2 text-japhub-gray-dark">
                  {String(r.data_ocorrencia ?? '—')} {String(r.hora_ocorrencia ?? '')}
                </td>
                <td className="max-w-[200px] px-4 py-2 text-japhub-gray-medium">{String(r.tabulacao ?? '—')}</td>
                <td className="max-w-[180px] truncate px-4 py-2 text-japhub-gray-dark">{String(d.razao_social ?? '—')}</td>
                <td className="max-w-[320px] px-4 py-2 text-sm text-japhub-gray-medium" title={String(r.historico ?? '')}>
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

  /* devolucoes */
  return (
    <table className="w-full min-w-[640px] text-left text-sm">
      <thead>
        <tr className="border-b border-japhub-gray-light bg-japhub-gray-light/60 text-sm font-semibold uppercase tracking-wide text-japhub-gray-dark">
          <th className="px-4 py-3">Data</th>
          <th className="px-4 py-3">Motivo</th>
          <th className="px-4 py-3">Devedor</th>
          <th className="px-4 py-3">Títulos</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => {
          const r = asRec(row);
          const d = asRec(r.devedor);
          const titulos = Array.isArray(r.titulos) ? r.titulos.length : 0;
          return (
            <tr key={String(r.id_devolucao ?? i)} className="border-b border-japhub-gray-light last:border-0 even:bg-japhub-gray-light/40">
              <td className="whitespace-nowrap px-4 py-2 text-japhub-gray-dark">{String(r.data_devolucao ?? '—')}</td>
              <td className="max-w-[260px] px-4 py-2 text-japhub-gray-medium">{String(r.motivo ?? '—')}</td>
              <td className="max-w-[200px] truncate px-4 py-2 text-japhub-gray-dark">{String(d.razao_social ?? '—')}</td>
              <td className="px-4 py-2 text-japhub-gray-dark">{titulos}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
