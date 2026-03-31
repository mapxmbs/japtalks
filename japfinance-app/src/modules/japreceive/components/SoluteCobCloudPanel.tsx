import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { JAPRECEIVE_PAGE_BG } from '../theme';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { SoluteClientOption, SoluteListPage } from '../../../services/japreceive/types';
import { Button } from '../../../components/ui/Button';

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

export function SoluteCobCloudPanel({ onBack, hideInlineBack = false }: SoluteCobCloudPanelProps) {
  const [clients, setClients] = useState<SoluteClientOption[]>([]);
  const [client, setClient] = useState<string>('japura');
  const [tab, setTab] = useState<SoluteTab>('titulos');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<SoluteListPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const canNext = (data?.query.length ?? 0) >= PAGE_SIZE;
  const canPrev = page > 0;

  const tabLabel: Record<SoluteTab, string> = {
    titulos: 'Títulos',
    devedores: 'Devedores',
    ocorrencias: 'Ocorrências',
    devolucoes: 'Devoluções',
  };

  return (
    <div className={`min-h-screen ${JAPRECEIVE_PAGE_BG} px-4 pb-8 pt-0 sm:px-6 lg:px-8`}>
      <div className="mx-auto max-w-[1440px]">
        {!hideInlineBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-japhub-gray-medium transition-colors hover:text-japhub-gray-dark"
          >
            <ArrowLeft className="size-4 shrink-0" />
            Voltar ao painel do admin
          </button>
        )}

        <header className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-japhub-gray-dark sm:text-2xl">Solute</h1>
          <p className="mt-1 text-sm text-japhub-gray-medium">
            Consulta à assessoria de cobrança (somente administradores).
          </p>
        </header>

        {clients.length === 0 ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Nenhum cliente Solute disponível ou integração inativa. Configure{' '}
            <code className="rounded bg-white/80 px-1">SOLUTE_TOKEN_COMPANY</code> e{' '}
            <code className="rounded bg-white/80 px-1">SOLUTE_TOKEN_CLIENT_*</code> no backend.
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <label className="flex flex-col gap-1 text-sm font-medium text-japhub-gray-medium sm:min-w-[200px]">
                Empresa (credor)
                <select
                  value={client}
                  onChange={(e) => {
                    setClient(e.target.value);
                    setPage(0);
                  }}
                  className="rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-gray-dark"
                >
                  {clients.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-wrap gap-2">
                {(Object.keys(tabLabel) as SoluteTab[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTab(t);
                      setPage(0);
                    }}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                      tab === t
                        ? 'border-black bg-black text-white'
                        : 'border-japhub-gray-light bg-white text-japhub-gray-medium hover:bg-japhub-gray-light'
                    }`}
                  >
                    {tabLabel[t]}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-japhub-gray-medium">
                Página {page + 1}
                {data ? ` · até ${data.query.length} registros nesta página` : ''}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canPrev || loading}
                  className="rounded-lg border-japhub-gray-light"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft className="size-4" />
                  Anterior
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canNext || loading}
                  className="rounded-lg border-japhub-gray-light"
                  onClick={() => setPage((p) => p + 1)}
                >
                  Próxima
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                {error}
              </div>
            )}

            {loading ? (
              <p className="text-sm text-japhub-gray-medium">Carregando…</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-japhub-gray-light bg-white">
                <SoluteTable tab={tab} rows={data?.query ?? []} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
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
          <tr className="border-b border-japhub-gray-light bg-japhub-gray-light/60 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">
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
              <tr key={String(r.id_titulo ?? i)} className="border-b border-japhub-gray-light last:border-0">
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
          <tr className="border-b border-japhub-gray-light bg-japhub-gray-light/60 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">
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
              <tr key={String(r.id_devedor ?? i)} className="border-b border-japhub-gray-light last:border-0">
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
          <tr className="border-b border-japhub-gray-light bg-japhub-gray-light/60 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">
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
              <tr key={String(r.id_ocorrencia ?? i)} className="border-b border-japhub-gray-light last:border-0 align-top">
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
        <tr className="border-b border-japhub-gray-light bg-japhub-gray-light/60 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">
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
            <tr key={String(r.id_devolucao ?? i)} className="border-b border-japhub-gray-light last:border-0">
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
