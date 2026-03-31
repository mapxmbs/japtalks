import { useCallback, useEffect, useState, useMemo } from 'react';
import { CreditCard } from 'lucide-react';
import { PageToolbar } from '@japhub/shared';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetPaymentItem } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';

export const BudgetPaymentsPage = () => {
  const [payments, setPayments] = useState<BudgetPaymentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchPayments = useCallback(async () => {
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
    fetchPayments();
  }, [fetchPayments]);

  const filtered = useMemo(() => {
    if (!searchTerm) return payments;
    const q = searchTerm.toLowerCase();
    return payments.filter(
      (p) =>
        p.fornecedor.toLowerCase().includes(q) ||
        p.item.toLowerCase().includes(q) ||
        p.categoria.toLowerCase().includes(q) ||
        p.numeroDocumento?.toLowerCase().includes(q),
    );
  }, [payments, searchTerm]);

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          onSearchChange={setSearchTerm}
          searchValue={searchTerm}
          searchPlaceholder="Buscar fornecedor, item, categoria, documento..."
        />
      }
    >
      {isLoading ? (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden animate-pulse h-64" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={searchTerm ? 'Nenhum resultado' : 'Nenhum pagamento vinculado'}
          description={searchTerm ? `Nenhum pagamento corresponde a "${searchTerm}".` : 'Os lançamentos JAPPay do centro de custo aparecerão aqui quando o backend estiver integrado.'}
        />
      ) : (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-japhub-gray-light/60 border-b border-japhub-gray-medium/12">
                <tr>
                  {['Data', 'Fornecedor', 'Item', 'Categoria'].map((h) => (
                    <th key={h} className="text-left p-3 text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">{h}</th>
                  ))}
                  <th className="text-right p-3 text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">Valor</th>
                  {['Status', 'Documento'].map((h) => (
                    <th key={h} className="text-left p-3 text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/20 transition-colors">
                    <td className="p-3 text-japhub-gray-medium">{p.data}</td>
                    <td className="p-3 font-medium text-japhub-gray-dark">{p.fornecedor}</td>
                    <td className="p-3 text-japhub-gray-dark">{p.item}</td>
                    <td className="p-3 text-japhub-gray-medium">{p.categoria}</td>
                    <td className="p-3 text-right font-medium tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(p.valor)}</td>
                    <td className="p-3"><span className="rounded-md bg-japhub-gray-light px-2 py-0.5 text-xs font-medium text-japhub-gray-dark">{p.status}</span></td>
                    <td className="p-3 text-japhub-gray-medium">{p.numeroDocumento ?? '—'}</td>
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
