import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, FileText, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { japFinanceApi } from '../../../services/japFinanceApi';
import { useModulePermissions } from '../../../contexts/ModulePermissionContext';
import {
  ListPaymentRequestsQuery,
  PaymentRequest,
  PaymentRequestStatus,
} from '../../../services/types';
import { PaymentRequestCard } from '../../../components/requests/PaymentRequestCard';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';
import { EmptyState } from '../../../components/ui/EmptyState';
import { SearchBar } from '../../../components/ui/SearchBar';
import { FilterTab, FilterTabs } from '../../../components/ui/FilterTabs';
import { formatCurrencyBRL } from '../../../utils/transformers';
import { MetricCard } from '../../../components/ui/MetricCard';

type StatusFilterKey = 'all' | 'pending' | 'paid' | 'rejected';

const STATUS_FILTERS: Record<StatusFilterKey, { label: string; statuses?: PaymentRequestStatus[] }> = {
  all: { label: 'Todas' },
  pending: {
    label: 'Pendentes',
    statuses: ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING'],
  },
  paid: {
    label: 'Pagas',
    statuses: ['PAID', 'CLOSED'],
  },
  rejected: {
    label: 'Reprovadas ou canceladas',
    statuses: ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED'],
  },
};

const STATUS_TABS: FilterTab[] = [
  { id: 'all', label: 'Todas' },
  { id: 'pending', label: 'Pendentes', variant: 'info' },
  { id: 'paid', label: 'Pagas', variant: 'success' },
  { id: 'rejected', label: 'Reprovadas', variant: 'danger' },
];

export const CardExpensesPage = () => {
  const navigate = useNavigate();
  const { canViewAllRequests } = useModulePermissions();
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [advancedFilters, setAdvancedFilters] = useState<Partial<ListPaymentRequestsQuery>>({});

  const fetchRequests = useCallback(async () => {
    try {
      setIsLoading(true);
      const filters = STATUS_FILTERS[statusFilter].statuses;

      const response = await japFinanceApi.listRequests({
        page: 1,
        limit: 50,
        status: filters,
        search: searchTerm || undefined,
        // Filtrar apenas despesas de cartão
        paymentMethod: 'CARD',
        ...advancedFilters,
      });

      setRequests(response.data);
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível carregar as despesas de cartão.');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, searchTerm, advancedFilters]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const summary = useMemo(() => {
    const total = requests.length;
    const pending = requests.filter((r) => 
      ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING'].includes(r.status)
    ).length;
    const paid = requests.filter((r) => ['PAID', 'CLOSED'].includes(r.status)).length;
    const totalValue = requests.reduce((sum, r) => sum + r.grossAmount, 0);
    const paidValue = requests
      .filter((r) => ['PAID', 'CLOSED'].includes(r.status))
      .reduce((sum, r) => sum + r.grossAmount, 0);

    return { total, pending, paid, totalValue, paidValue };
  }, [requests]);

  const emptyDescription = useMemo(() => {
    if (isLoading) return 'Buscando despesas de cartão...';
    if (statusFilter === 'pending') {
      return 'Nenhuma despesa de cartão pendente.';
    }
    if (statusFilter === 'paid') {
      return 'Nenhuma despesa de cartão paga encontrada.';
    }
    return 'Nenhuma despesa de cartão encontrada para o filtro atual.';
  }, [statusFilter, isLoading]);

  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-3xl border border-neutral-200 bg-white/85 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-japhub-black">Despesas de Cartão</h1>
            <p className="text-sm text-japhub-gray-medium mt-1">
              Gerencie todas as compras registradas no cartão. Estas despesas não contabilizam em contas a pagar.
            </p>
          </div>
          <FilterTabs
            tabs={STATUS_TABS}
            activeTab={statusFilter}
            onChange={(tabId) => setStatusFilter(tabId as StatusFilterKey)}
            className="w-full md:w-auto"
          />
        </div>

        <SearchBar
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Buscar por centro de custo, fornecedor ou descrição..."
          className="w-full"
        />
      </section>

      {!canViewAllRequests() && (
        <div className="rounded-2xl border border-info-200 bg-info-50 p-4">
          <p className="text-sm text-info-800">
            <strong>Mostrando apenas suas despesas de cartão.</strong> Você só tem acesso às despesas que você criou.
          </p>
        </div>
      )}

      {/* Métricas */}
      <section className="grid gap-6 md:grid-cols-4">
        <MetricCard
          title="Total de Despesas"
          value={`${summary.total}`}
          caption="Despesas de cartão registradas"
          icon={<CreditCard className="h-8 w-8" />}
        />
        <MetricCard
          title="Pendentes"
          value={`${summary.pending}`}
          caption="Aguardando aprovação ou processamento"
          icon={<FileText className="h-8 w-8" />}
        />
        <MetricCard
          title="Valor Total"
          value={formatCurrencyBRL(summary.totalValue)}
          caption="Soma de todas as despesas"
          icon={<CreditCard className="h-8 w-8" />}
        />
        <MetricCard
          title="Valor Pago"
          value={formatCurrencyBRL(summary.paidValue)}
          caption="Despesas já processadas"
          icon={<CreditCard className="h-8 w-8" />}
        />
      </section>

      {requests.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={isLoading ? 'Carregando despesas...' : 'Nenhuma despesa de cartão encontrada'}
          description={emptyDescription}
        />
      ) : (
        <div className="grid gap-6">
          {requests.map((request) => (
            <PaymentRequestCard
              key={request.id}
              request={request}
              onOpenDetails={() => setSelectedRequestForDetails(request)}
              hidePrimaryAction={true}
            />
          ))}
        </div>
      )}

      <PaymentRequestDetailsModal
        request={selectedRequestForDetails}
        isOpen={!!selectedRequestForDetails}
        onClose={() => setSelectedRequestForDetails(null)}
      />
    </div>
  );
};

