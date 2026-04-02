import { useCallback, useEffect, useState, useMemo } from 'react';
import { FileSpreadsheet, Table2, ArrowUpDown, ChevronUp, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetLineItem } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayToolbarIconClass, jappaySelect } from '../../jappay/jappayUi';
import { LoadingView } from '../../../components/ui/LoadingView';

type SortKey = 'itemNome' | 'codigoCentroCusto' | 'categoria' | 'orcadoAcumulado' | 'realizadoAcumulado' | 'saldo' | 'pctConsumido';
type SortDir = 'asc' | 'desc';

export const BudgetLinesPage = () => {
  const [lines, setLines] = useState<BudgetLineItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [ccFilter, setCcFilter] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('orcadoAcumulado');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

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

  const costCenters = useMemo(() => {
    const set = new Set<string>();
    lines.forEach((l) => { if (l.codigoCentroCusto) set.add(l.codigoCentroCusto); });
    return Array.from(set).sort();
  }, [lines]);

  const filtered = useMemo(() => {
    let list = lines;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (r) =>
          r.itemNome.toLowerCase().includes(q) ||
          r.codigoCentroCusto.toLowerCase().includes(q) ||
          r.categoria.toLowerCase().includes(q),
      );
    }
    if (ccFilter) {
      list = list.filter((r) => r.codigoCentroCusto === ccFilter);
    }
    return list;
  }, [lines, searchTerm, ccFilter]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      let va: string | number; let vb: string | number;
      switch (sortKey) {
        case 'itemNome': va = a.itemNome.toLowerCase(); vb = b.itemNome.toLowerCase(); break;
        case 'codigoCentroCusto': va = a.codigoCentroCusto.toLowerCase(); vb = b.codigoCentroCusto.toLowerCase(); break;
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
    const statusLabel = (s: BudgetLineItem['status']) =>
      s === 'estouro' ? 'Estourado' : s === 'atencao' ? 'Atenção' : 'OK';
    const header = ['Item', 'Código CC', 'Categoria', 'Orçado acum.', 'Realizado acum.', 'Saldo', '% utilizado', 'Status'];
    const rows = sorted.map((r) => [r.itemNome, r.codigoCentroCusto, r.categoria, String(r.orcadoAcumulado), String(r.realizadoAcumulado), String(r.saldo), String(r.pctConsumido), statusLabel(r.status)]);
    const csv = [header, ...rows].map((row) => row.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'linhas-orcamentarias.csv'; a.click();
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
          searchPlaceholder="Buscar item, centro de custo, categoria..."
          customActions={
            <div className="flex items-center gap-2">
              <select value={ccFilter} onChange={(e) => setCcFilter(e.target.value)} className={jappaySelect}>
                <option value="">Todos os setores</option>
                {costCenters.map((cc) => <option key={cc} value={cc}>{cc}</option>)}
              </select>
              <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={jappaySelect}>
                {[new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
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
        <EmptyState icon={Table2} title={searchTerm || ccFilter ? 'Nenhum resultado' : 'Nenhuma linha de orçamento'} description={searchTerm || ccFilter ? 'Nenhum item corresponde aos filtros aplicados.' : `Nenhuma linha de orçamento encontrada para ${year}.`} />
      ) : (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-japhub-gray-light/60 border-b border-japhub-gray-medium/12">
                <tr>
                  <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('itemNome')}>Item<SortIcon col="itemNome" /></th>
                  <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('codigoCentroCusto')}>Código CC<SortIcon col="codigoCentroCusto" /></th>
                  <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('categoria')}>Categoria<SortIcon col="categoria" /></th>
                  <th className={clsx(thClass, 'text-right')} onClick={() => toggleSort('orcadoAcumulado')}>Orçado acum.<SortIcon col="orcadoAcumulado" /></th>
                  <th className={clsx(thClass, 'text-right')} onClick={() => toggleSort('realizadoAcumulado')}>Realizado acum.<SortIcon col="realizadoAcumulado" /></th>
                  <th className={clsx(thClass, 'text-right')} onClick={() => toggleSort('saldo')}>Saldo<SortIcon col="saldo" /></th>
                  <th className={clsx(thClass, 'text-right')} onClick={() => toggleSort('pctConsumido')}>%<SortIcon col="pctConsumido" /></th>
                  <th className="p-3 text-center text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((row, i) => (
                  <tr key={row.itemNome + row.codigoCentroCusto + i} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/20 transition-colors">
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
