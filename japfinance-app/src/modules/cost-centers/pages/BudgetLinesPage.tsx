import { useCallback, useEffect, useState, useMemo } from 'react';
import { FileSpreadsheet, Table2 } from 'lucide-react';
import clsx from 'clsx';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetLineItem } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayToolbarIconClass, jappaySelect } from '../../jappay/jappayUi';
import { LoadingView } from '../../../components/ui/LoadingView';

export const BudgetLinesPage = () => {
  const [lines, setLines] = useState<BudgetLineItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());

  const fetchLines = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await japBudgetApi.getLines({ year });
      setLines(data ?? []);
    } catch (e) {
      console.error(e);
      toast.error('Não foi possível carregar as linhas.');
      setLines([]);
    } finally {
      setIsLoading(false);
    }
  }, [year]);

  useEffect(() => {
    fetchLines();
  }, [fetchLines]);

  const filtered = useMemo(() => {
    if (!searchTerm) return lines;
    const q = searchTerm.toLowerCase();
    return lines.filter(
      (r) =>
        r.itemNome.toLowerCase().includes(q) ||
        r.codigoCentroCusto.toLowerCase().includes(q) ||
        r.categoria.toLowerCase().includes(q),
    );
  }, [lines, searchTerm]);

  const handleExport = useCallback(() => {
    if (!filtered.length) {
      toast('Nenhum dado para exportar.');
      return;
    }
    const statusLabel = (s: BudgetLineItem['status']) =>
      s === 'estouro' ? 'Estourado' : s === 'atencao' ? 'Atenção' : 'OK';
    const header = [
      'Item',
      'Código CC',
      'Categoria',
      'Orçado acum.',
      'Realizado acum.',
      'Saldo',
      '% utilizado',
      'Status',
    ];
    const rows = filtered.map((r) => [
      r.itemNome ?? '',
      r.codigoCentroCusto ?? '',
      r.categoria ?? '',
      String(r.orcadoAcumulado ?? 0),
      String(r.realizadoAcumulado ?? 0),
      String(r.saldo ?? 0),
      String(r.pctConsumido ?? 0),
      statusLabel(r.status),
    ]);
    const csv = [header, ...rows].map((row) => row.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'linhas-orcamentarias.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Arquivo exportado com sucesso!');
  }, [filtered]);

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          onSearchChange={setSearchTerm}
          searchValue={searchTerm}
          searchPlaceholder="Buscar item, centro de custo, categoria..."
          customActions={
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={jappaySelect}>
              {[new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          }
          rightActions={
            <button
              type="button"
              onClick={handleExport}
              className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
              title="Exportar CSV"
            >
              <FileSpreadsheet className={jappayToolbarIconClass} strokeWidth={2} />
              <span className="hidden sm:inline">Exportar</span>
            </button>
          }
        />
      }
    >
      {isLoading ? (
        <LoadingView inline />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Table2}
          title={searchTerm ? 'Nenhum resultado' : 'Nenhuma linha de orçamento'}
          description={searchTerm ? `Nenhum item corresponde a "${searchTerm}".` : `Nenhuma linha de orçamento encontrada para ${year}.`}
        />
      ) : (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-japhub-gray-light/60 border-b border-japhub-gray-medium/12">
                <tr>
                  {['Item', 'Código CC', 'Categoria'].map((h) => (
                    <th key={h} className="text-left p-3 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">{h}</th>
                  ))}
                  {['Orçado acum.', 'Realizado acum.', 'Saldo', '%'].map((h) => (
                    <th key={h} className="text-right p-3 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">{h}</th>
                  ))}
                  <th className="text-center p-3 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row, i) => (
                  <tr key={row.itemNome + i} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/20 transition-colors">
                    <td className="max-w-[240px] truncate p-3 text-japhub-gray-dark" title={row.itemNome}>{row.itemNome}</td>
                    <td className="max-w-[240px] truncate p-3 text-japhub-gray-medium" title={row.codigoCentroCusto}>{row.codigoCentroCusto}</td>
                    <td className="max-w-[240px] truncate p-3 text-japhub-gray-medium" title={row.categoria}>{row.categoria}</td>
                    <td className="p-3 text-right font-medium tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(row.orcadoAcumulado)}</td>
                    <td className="p-3 text-right font-medium tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(row.realizadoAcumulado)}</td>
                    <td className="p-3 text-right font-medium tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(row.saldo)}</td>
                    <td className="p-3 text-right tabular-nums text-japhub-gray-medium">{row.pctConsumido.toFixed(1)}%</td>
                    <td className="p-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-md text-sm font-medium ${
                        row.status === 'estouro' ? 'bg-red-50 text-red-700' :
                        row.status === 'atencao' ? 'bg-amber-50 text-amber-700' : 'bg-japhub-gray-light text-japhub-gray-dark'
                      }`}>
                        {row.status === 'estouro' ? 'Estourado' : row.status === 'atencao' ? 'Atenção' : 'OK'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </JappayPageScaffold>
  );
};
