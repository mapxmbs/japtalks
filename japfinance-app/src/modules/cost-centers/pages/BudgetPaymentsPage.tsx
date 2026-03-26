import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Filter } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetPaymentItem } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { DesignTokens } from '@japhub/shared';
import clsx from 'clsx';

export const BudgetPaymentsPage = () => {
  const [payments, setPayments] = useState<BudgetPaymentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetch = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await japBudgetApi.getPayments({ page: 1, limit: 50 });
      setPayments(res.data ?? []);
    } catch (e) {
      console.error(e);
      toast.error('Não foi possível carregar os pagamentos.');
      setPayments([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-md flex flex-wrap items-center gap-4">
        <Button variant="secondary" size="sm">
          <Filter className="h-4 w-4 mr-2" />
          Filtros (status, categoria, fornecedor, período)
        </Button>
      </section>

      {isLoading ? (
        <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-md animate-pulse h-64" />
      ) : payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Nenhum pagamento vinculado"
          description="Os lançamentos JAPPay do centro de custo aparecerão aqui quando o backend estiver integrado. Clique no item para abrir o detalhe no JAPPay."
        />
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-japhub-gray-light border-b border-zinc-200">
                <tr>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-left p-4')}>
                    Data
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-left p-4')}>
                    Fornecedor
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-left p-4')}>
                    Item
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-left p-4')}>
                    Categoria
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-right p-4')}>
                    Valor
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-left p-4')}>
                    Status
                  </th>
                  <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text', 'text-left p-4')}>
                    Documento
                  </th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-zinc-100 hover:bg-zinc-50/50">
                    <td className="p-4 text-japhub-gray-medium">{p.data}</td>
                    <td className="p-4 font-medium text-japhub-text">{p.fornecedor}</td>
                    <td className="p-4 text-japhub-text">{p.item}</td>
                    <td className="p-4 text-japhub-gray-medium">{p.categoria}</td>
                    <td className="p-4 text-right font-medium text-japhub-text">{formatCurrencyBRL(p.valor)}</td>
                    <td className="p-4"><span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-japhub-text">{p.status}</span></td>
                    <td className="p-4 text-japhub-gray-medium">{p.numeroDocumento ?? '—'}</td>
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
