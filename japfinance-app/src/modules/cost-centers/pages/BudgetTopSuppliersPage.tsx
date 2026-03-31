import { useCallback, useEffect, useState } from 'react';
import { Users, FileSpreadsheet } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetTopSupplier } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';

export const BudgetTopSuppliersPage = () => {
  const [suppliers, setSuppliers] = useState<BudgetTopSupplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [year] = useState(new Date().getFullYear());

  const fetch = useCallback(async () => {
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
    fetch();
  }, [fetch]);

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3 flex flex-wrap items-center gap-3">
        <Button variant="primary" size="sm" onClick={() => toast('Exportação quando backend estiver ativo.')}>
          <FileSpreadsheet className="h-4 w-4 mr-1.5" />
          Exportar Excel
        </Button>
      </section>

      {isLoading ? (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden animate-pulse h-64" />
      ) : suppliers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum fornecedor no período"
          description="O ranking de fornecedores por volume realizado será preenchido quando o backend estiver integrado ao JAPPay."
        />
      ) : (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-japhub-gray-light/60 border-b border-japhub-gray-medium/12">
                <tr>
                  {['Fornecedor', 'CNPJ', 'Categoria'].map((h) => (
                    <th key={h} className="text-left p-3 text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">{h}</th>
                  ))}
                  {['Valor total', 'Pagamentos'].map((h) => (
                    <th key={h} className="text-right p-3 text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">{h}</th>
                  ))}
                  <th className="text-left p-3 text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">Último pagamento</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((s, i) => (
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
    </div>
  );
};
