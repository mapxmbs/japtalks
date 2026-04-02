import { useCallback, useEffect, useState, useMemo } from 'react';
import { CreditCard } from 'lucide-react';
import { PageToolbar } from '@japhub/shared';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetPaymentItem } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappaySelect } from '../../jappay/jappayUi';
import { LoadingView } from '../../../components/ui/LoadingView';

type StatusFilterKey = 'ALL' | 'PAID' | 'SUBMITTED' | 'COMPLIANCE_PENDING' | 'AWAITING_SCHEDULING' | 'SCHEDULED' | 'CANCELED' | 'REJECTED';

const STATUS_TABS: Array<{ id: StatusFilterKey; label: string }> = [
  { id: 'ALL', label: 'Todos' },
  { id: 'PAID', label: 'Pago' },
  { id: 'SUBMITTED', label: 'Enviado' },
  { id: 'COMPLIANCE_PENDING', label: 'Compliance' },
  { id: 'AWAITING_SCHEDULING', label: 'Agendamento' },
  { id: 'SCHEDULED', label: 'Agendado' },
  { id: 'CANCELED', label: 'Cancelado' },
  { id: 'REJECTED', label: 'Rejeitado' },
];

const STATUS_BADGE: Record<string, { bg: string; text: string; label: string }> = {
  PAID: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Pago' },
  CLOSED: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Fechado' },
  SUBMITTED: { bg: 'bg-blue-50', text: 'text-blue-700', label: 'Enviado' },
  COMPLIANCE_PENDING: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Compliance' },
  AWAITING_SCHEDULING: { bg: 'bg-purple-50', text: 'text-purple-700', label: 'Agendamento' },
  SCHEDULED: { bg: 'bg-indigo-50', text: 'text-indigo-700', label: 'Agendado' },
  CANCELED: { bg: 'bg-red-50', text: 'text-red-700', label: 'Cancelado' },
  REJECTED: { bg: 'bg-red-50', text: 'text-red-700', label: 'Rejeitado' },
  DRAFT: { bg: 'bg-zinc-100', text: 'text-zinc-600', label: 'Rascunho' },
};

const getStatusBadge = (status: string) => STATUS_BADGE[status] ?? { bg: 'bg-zinc-100', text: 'text-zinc-600', label: status };

export const BudgetPaymentsPage = () => {
  const [payments, setPayments] = useState<BudgetPaymentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('ALL');
  const [year, setYear] = useState(new Date().getFullYear());

  const fetchPayments = useCallback(async () => {
    try {
      setIsLoading(true);
      const statusParam = statusFilter !== 'ALL' ? [statusFilter] : undefined;
      const res = await japBudgetApi.getPayments({ page: 1, limit: 200, year, status: statusParam });
      setPayments(res.data ?? []);
    } catch (e) {
      console.error(e);
      toast.error('Não foi possível carregar os pagamentos.');
      setPayments([]);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, year]);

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
        p.costCenterCode?.toLowerCase().includes(q) ||
        p.numeroDocumento?.toLowerCase().includes(q),
    );
  }, [payments, searchTerm]);

  const totalValor = useMemo(() => filtered.reduce((acc, p) => acc + p.valor, 0), [filtered]);

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={STATUS_TABS}
          activeFilter={statusFilter}
          onFilterChange={(id) => setStatusFilter(id as StatusFilterKey)}
          onSearchChange={setSearchTerm}
          searchValue={searchTerm}
          searchPlaceholder="Buscar fornecedor, item, categoria, CC, documento..."
          customActions={
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={jappaySelect}>
              {[new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          }
        />
      }
    >
      {isLoading ? (
        <LoadingView inline />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={searchTerm ? 'Nenhum resultado' : 'Nenhum pagamento encontrado'}
          description={searchTerm ? `Nenhum pagamento corresponde a "${searchTerm}".` : 'Nenhum lançamento encontrado para os filtros selecionados.'}
        />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <p className="text-sm text-japhub-gray-medium">
              <span className="font-semibold text-japhub-gray-dark">{filtered.length}</span> lançamento{filtered.length !== 1 ? 's' : ''}
            </p>
            <p className="text-sm text-japhub-gray-medium">
              Total: <span className="font-semibold text-japhub-gray-dark">{formatCurrencyBRL(totalValor)}</span>
            </p>
          </div>
          <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-japhub-gray-light/60 border-b border-japhub-gray-medium/12">
                  <tr>
                    {['Data', 'Fornecedor', 'Item', 'Categoria', 'Centro Custo'].map((h) => (
                      <th key={h} className="text-left p-3 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">{h}</th>
                    ))}
                    <th className="text-right p-3 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">Valor</th>
                    {['Status', 'Tipo', 'Documento'].map((h) => (
                      <th key={h} className="text-left p-3 text-sm font-semibold uppercase tracking-wide text-japhub-gray-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => {
                    const badge = getStatusBadge(p.status);
                    return (
                      <tr key={p.id} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/20 transition-colors">
                        <td className="p-3 text-japhub-gray-medium whitespace-nowrap">{p.data}</td>
                        <td className="p-3 font-medium text-japhub-gray-dark">{p.fornecedor}</td>
                        <td className="p-3 text-japhub-gray-dark">{p.item}</td>
                        <td className="p-3 text-japhub-gray-medium">{p.categoria}</td>
                        <td className="p-3 text-japhub-gray-medium">{p.costCenterCode ?? '—'}</td>
                        <td className="p-3 text-right font-medium tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(p.valor)}</td>
                        <td className="p-3">
                          <span className={`inline-block rounded-md px-2 py-0.5 text-sm font-medium ${badge.bg} ${badge.text}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="p-3 text-japhub-gray-medium text-sm">{p.tipo ?? '—'}</td>
                        <td className="p-3 text-japhub-gray-medium">{p.numeroDocumento ?? '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </JappayPageScaffold>
  );
};
