import { useCallback, useEffect, useState, useMemo } from 'react';
import { Package, FileSpreadsheet, ArrowUpDown, ChevronUp, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetTopItem } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayToolbarIconClass, jappaySelect } from '../../jappay/jappayUi';
import { LoadingView } from '../../../components/ui/LoadingView';

type SortKey = 'itemNome' | 'categoria' | 'orcadoAcumulado' | 'realizadoAcumulado' | 'desvioR' | 'desvioPct';
type SortDir = 'asc' | 'desc';

export const BudgetTopItemsPage = () => {
  const [items, setItems] = useState<BudgetTopItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [sortKey, setSortKey] = useState<SortKey>('realizadoAcumulado');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const fetchItems = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await japBudgetApi.getTopItems({ year });
      setItems(data ?? []);
    } catch (e) {
      console.error(e);
      toast.error('Não foi possível carregar o ranking.');
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [year]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const filtered = useMemo(() => {
    if (!searchTerm) return items;
    const q = searchTerm.toLowerCase();
    return items.filter(
      (r) => r.itemNome.toLowerCase().includes(q) || r.categoria.toLowerCase().includes(q),
    );
  }, [items, searchTerm]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      let va: string | number; let vb: string | number;
      switch (sortKey) {
        case 'itemNome': va = a.itemNome.toLowerCase(); vb = b.itemNome.toLowerCase(); break;
        case 'categoria': va = a.categoria.toLowerCase(); vb = b.categoria.toLowerCase(); break;
        default: va = a[sortKey]; vb = b[sortKey]; break;
      }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('desc'); }
  };

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown className="inline w-3.5 h-3.5 ml-1 opacity-40" />;
    return sortDir === 'asc'
      ? <ChevronUp className="inline w-3.5 h-3.5 ml-1" />
      : <ChevronDown className="inline w-3.5 h-3.5 ml-1" />;
  };

  const handleExport = useCallback(() => {
    if (!sorted.length) { toast('Nenhum dado para exportar.'); return; }
    const header = ['Item', 'Categoria', 'Orçado acum.', 'Realizado acum.', 'Desvio R$', 'Desvio %'];
    const rows = sorted.map((r) => [r.itemNome, r.categoria, String(r.orcadoAcumulado), String(r.realizadoAcumulado), String(r.desvioR), String(r.desvioPct)]);
    const csv = [header, ...rows].map((row) => row.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'top-itens-orcamento.csv'; a.click();
    URL.revokeObjectURL(url);
    toast.success('Arquivo exportado com sucesso!');
  }, [sorted]);

  const thClass = 'p-3 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium cursor-pointer select-none hover:text-japhub-gray-dark transition-colors';

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          onSearchChange={setSearchTerm}
          searchValue={searchTerm}
          searchPlaceholder="Buscar item, categoria..."
          customActions={
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={jappaySelect}>
              {[new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          }
          rightActions={
            <button type="button" onClick={handleExport} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Exportar CSV">
              <FileSpreadsheet className={jappayToolbarIconClass} strokeWidth={2} />
              <span className="hidden sm:inline">Exportar</span>
            </button>
          }
        />
      }
    >
      {isLoading ? (
        <LoadingView inline />
      ) : sorted.length === 0 ? (
        <EmptyState icon={Package} title={searchTerm ? 'Nenhum resultado' : 'Nenhum item no período'} description={searchTerm ? `Nenhum item corresponde a "${searchTerm}".` : `Nenhum item encontrado para ${year}.`} />
      ) : (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-japhub-gray-light/60 border-b border-japhub-gray-medium/12">
                <tr>
                  <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('itemNome')}>Item<SortIcon col="itemNome" /></th>
                  <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('categoria')}>Categoria<SortIcon col="categoria" /></th>
                  <th className={clsx(thClass, 'text-right')} onClick={() => toggleSort('orcadoAcumulado')}>Orçado acum.<SortIcon col="orcadoAcumulado" /></th>
                  <th className={clsx(thClass, 'text-right')} onClick={() => toggleSort('realizadoAcumulado')}>Realizado acum.<SortIcon col="realizadoAcumulado" /></th>
                  <th className={clsx(thClass, 'text-right')} onClick={() => toggleSort('desvioR')}>Desvio R$<SortIcon col="desvioR" /></th>
                  <th className={clsx(thClass, 'text-right')} onClick={() => toggleSort('desvioPct')}>Desvio %<SortIcon col="desvioPct" /></th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((row, i) => (
                  <tr key={row.itemNome + row.categoria + i} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/20 transition-colors">
                    <td className="p-3 font-medium text-japhub-gray-dark">{row.itemNome}</td>
                    <td className="p-3 text-japhub-gray-medium">{row.categoria}</td>
                    <td className="p-3 text-right tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(row.orcadoAcumulado)}</td>
                    <td className="p-3 text-right tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(row.realizadoAcumulado)}</td>
                    <td className="p-3 text-right font-medium tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(row.desvioR)}</td>
                    <td className="p-3 text-right tabular-nums text-japhub-gray-medium">{row.desvioPct.toFixed(1)}%</td>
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
