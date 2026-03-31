import { useCallback, useEffect, useState, useMemo } from 'react';
import { Users, FileSpreadsheet } from 'lucide-react';
import clsx from 'clsx';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetTopSupplier } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayToolbarIconClass } from '../../jappay/jappayUi';

export const BudgetTopSuppliersPage = () => {
  const [suppliers, setSuppliers] = useState<BudgetTopSupplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [year] = useState(new Date().getFullYear());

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

  const handleExport = useCallback(() => {
    if (!filtered.length) {
      toast('Nenhum dado para exportar.');
      return;
    }
    const header = [
      'Fornecedor',
      'CNPJ',
      'Categoria',
      'Valor total',
      'Pagamentos',
      'Último pagamento',
    ];
    const rows = filtered.map((s) => [
      s.supplierName ?? '',
      s.supplierCnpj ?? '',
      s.category ?? '',
      String(s.valorTotal ?? 0),
      String(s.numeroPagamentos ?? 0),
      s.ultimoPagamento ?? '',
    ]);
    const csv = [header, ...rows].map((row) => row.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'top-fornecedores-orcamento.csv';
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
          searchPlaceholder="Buscar fornecedor, CNPJ, categoria..."
          rightActions={
            <button
              type="button"
              onClick={handleExport}
              className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
              title="Exportar Excel"
            >
              <FileSpreadsheet className={jappayToolbarIconClass} strokeWidth={2} />
              <span className="hidden sm:inline">Exportar</span>
            </button>
          }
        />
      }
    >
      {isLoading ? (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden animate-pulse h-64" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={searchTerm ? 'Nenhum resultado' : 'Nenhum fornecedor no período'}
          description={searchTerm ? `Nenhum fornecedor corresponde a "${searchTerm}".` : 'O ranking de fornecedores por volume será preenchido quando o backend estiver integrado.'}
        />
      ) : (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-japhub-gray-light/60 border-b border-japhub-gray-medium/12">
                <tr>
                  {['Fornecedor', 'CNPJ', 'Categoria'].map((h) => (
                    <th key={h} className="text-left p-3 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">{h}</th>
                  ))}
                  {['Valor total', 'Pagamentos'].map((h) => (
                    <th key={h} className="text-right p-3 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">{h}</th>
                  ))}
                  <th className="text-left p-3 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">Último pagamento</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, i) => (
                  <tr key={i} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/20 transition-colors">
                    <td className="p-3 font-medium text-japhub-gray-dark">{s.supplierName}</td>
                    <td className="p-3 text-japhub-gray-medium">{s.supplierCnpj ?? '—'}</td>
                    <td className="p-3 text-japhub-gray-medium">{s.category ?? '—'}</td>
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
