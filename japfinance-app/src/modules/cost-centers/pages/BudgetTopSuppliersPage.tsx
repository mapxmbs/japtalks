import { useCallback, useEffect, useState } from 'react';
import { Users, FileSpreadsheet } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetTopSupplier } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { DesignTokens } from '@japhub/shared';
import clsx from 'clsx';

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
    <div className="space-y-6">
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-md flex flex-wrap items-center gap-4">
        <Button variant="primary" size="sm" onClick={() => toast('Exportação quando backend estiver ativo.')}>
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          Exportar Excel
        </Button>
      </section>

      {isLoading ? (
        <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-md animate-pulse h-64" />
      ) : suppliers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum fornecedor no período"
          description="O ranking de fornecedores por volume realizado será preenchido quando o backend estiver integrado ao JAPPay."
        />
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-japhub-gray-light border-b border-zinc-200">
                <tr>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-left p-4')}>
                    Fornecedor
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-left p-4')}>
                    CNPJ
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-left p-4')}>
                    Categoria
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-right p-4')}>
                    Valor total
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-right p-4')}>
                    Pagamentos
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-left p-4')}>
                    Último pagamento
                  </th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((s, i) => (
                  <tr key={i} className="border-b border-zinc-100 hover:bg-zinc-50/50">
                    <td className="p-4 font-medium text-japhub-text">{s.supplierName}</td>
                    <td className="p-4 text-japhub-gray-medium">{s.supplierCnpj ?? '—'}</td>
                    <td className="p-4 text-japhub-gray-medium">{s.category ?? '—'}</td>
                    <td className="p-4 text-right font-medium text-japhub-text">{formatCurrencyBRL(s.valorTotal)}</td>
                    <td className="p-4 text-right text-japhub-gray-medium">{s.numeroPagamentos}</td>
                    <td className="p-4 text-japhub-gray-medium">{s.ultimoPagamento ?? '—'}</td>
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
