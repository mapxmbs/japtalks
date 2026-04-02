import { useCallback, useEffect, useState, useMemo } from 'react';
import { Users, FileSpreadsheet, ArrowUpDown, ChevronUp, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetTopSupplier } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayToolbarIconClass, jappaySelect } from '../../jappay/jappayUi';
import { LoadingView } from '../../../components/ui/LoadingView';

type SortKey = 'supplierName' | 'supplierCnpj' | 'category' | 'valorTotal' | 'numeroPagamentos' | 'ultimoPagamento';
type SortDir = 'asc' | 'desc';

export const BudgetTopSuppliersPage = () => {
  const [suppliers, setSuppliers] = useState<BudgetTopSupplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [sortKey, setSortKey] = useState<SortKey>('valorTotal');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const fetchSuppliers = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await japBudgetApi.getTopSuppliers({ year });
      setSuppliers(data ?? []);
    } catch (e) {
      console.error(e);
      toast.error('Não foi possível carregar o ranking.');
      setSuppliers([]);
    } finally {
      setIsLoading(false);
    }
  }, [year]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  const filtered = useMemo(() => {
    if (!searchTerm) return suppliers;
    const q = searchTerm.toLowerCase();
    return suppliers.filter(
      (s) =>
        s.supplierName.toLowerCase().includes(q) ||
        s.supplierCnpj?.toLowerCase().includes(q) ||
        s.category?.toLowerCase().includes(q),
    );
  }, [suppliers, searchTerm]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      let va: string | number; let vb: string | number;
      switch (sortKey) {
        case 'supplierName': va = a.supplierName.toLowerCase(); vb = b.supplierName.toLowerCase(); break;
        case 'supplierCnpj': va = (a.supplierCnpj ?? '').toLowerCase(); vb = (b.supplierCnpj ?? '').toLowerCase(); break;
        case 'category': va = (a.category ?? '').toLowerCase(); vb = (b.category ?? '').toLowerCase(); break;
        case 'ultimoPagamento': va = a.ultimoPagamento ?? ''; vb = b.ultimoPagamento ?? ''; break;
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
    const header = ['Fornecedor', 'CNPJ', 'Valor total', 'Pagamentos', 'Último pagamento'];
    const rows = sorted.map((s) => [s.supplierName, s.supplierCnpj ?? '', String(s.valorTotal), String(s.numeroPagamentos), s.ultimoPagamento ?? '']);
    const csv = [header, ...rows].map((row) => row.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'top-fornecedores-orcamento.csv'; a.click();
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
          searchPlaceholder="Buscar fornecedor, CNPJ..."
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
        <EmptyState icon={Users} title={searchTerm ? 'Nenhum resultado' : 'Nenhum fornecedor no período'} description={searchTerm ? `Nenhum fornecedor corresponde a "${searchTerm}".` : `Nenhum fornecedor encontrado para ${year}.`} />
      ) : (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-japhub-gray-light/60 border-b border-japhub-gray-medium/12">
                <tr>
                  <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('supplierName')}>Fornecedor<SortIcon col="supplierName" /></th>
                  <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('supplierCnpj')}>CNPJ<SortIcon col="supplierCnpj" /></th>
                  <th className={clsx(thClass, 'text-right')} onClick={() => toggleSort('valorTotal')}>Valor total<SortIcon col="valorTotal" /></th>
                  <th className={clsx(thClass, 'text-right')} onClick={() => toggleSort('numeroPagamentos')}>Pagamentos<SortIcon col="numeroPagamentos" /></th>
                  <th className={clsx(thClass, 'text-left')} onClick={() => toggleSort('ultimoPagamento')}>Último pagamento<SortIcon col="ultimoPagamento" /></th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((s, i) => (
                  <tr key={s.supplierName + i} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/20 transition-colors">
                    <td className="p-3 font-medium text-japhub-gray-dark">{s.supplierName}</td>
                    <td className="p-3 text-japhub-gray-medium">{s.supplierCnpj ?? '—'}</td>
                    <td className="p-3 text-right font-medium tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(s.valorTotal)}</td>
                    <td className="p-3 text-right tabular-nums text-japhub-gray-medium">{s.numeroPagamentos}</td>
                    <td className="p-3 text-japhub-gray-medium">{s.ultimoPagamento ?? '—'}</td>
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
