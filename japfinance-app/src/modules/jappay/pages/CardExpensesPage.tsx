import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, FileText, Search, Eye, ChevronDown, ChevronUp, Calendar, Clock, Check } from 'lucide-react';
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
import { PaymentRequestHistoryModal } from '../../../components/requests/PaymentRequestHistoryModal';
import { EmptyState } from '../../../components/ui/EmptyState';
import { SearchBar } from '../../../components/ui/SearchBar';
import { FilterTab, FilterTabs } from '../../../components/ui/FilterTabs';
import { formatCurrencyBRL } from '../../../utils/transformers';
import { MetricCard } from '../../../components/ui/MetricCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import clsx from 'clsx';

type StatusFilterKey = 'all' | 'pending' | 'completed' | 'rejected';

const STATUS_FILTERS: Record<StatusFilterKey, { label: string; statuses?: PaymentRequestStatus[] }> = {
  all: { label: 'Todas' },
  pending: {
    label: 'Pendentes',
    statuses: ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING', 'SCHEDULED'],
  },
  completed: {
    label: 'Concluídas',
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
  { id: 'completed', label: 'Concluídas', variant: 'success' },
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
  const [selectedRequestForHistory, setSelectedRequestForHistory] = useState<PaymentRequest | null>(null);
  const [advancedFilters, setAdvancedFilters] = useState<Partial<ListPaymentRequestsQuery>>({});
  const [markingInvoiceAsPaid, setMarkingInvoiceAsPaid] = useState<string | null>(null);
  const [invoiceToMarkAsPaid, setInvoiceToMarkAsPaid] = useState<{ dueDate: string; expenses: PaymentRequest[] } | null>(null);
  const [paymentDate, setPaymentDate] = useState<string>('');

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
      ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING', 'SCHEDULED'].includes(r.status)
    ).length;
    const completed = requests.filter((r) => ['PAID', 'CLOSED'].includes(r.status)).length;
    const totalValue = requests.reduce((sum, r) => sum + r.grossAmount, 0);
    const completedValue = requests
      .filter((r) => ['PAID', 'CLOSED'].includes(r.status))
      .reduce((sum, r) => sum + r.grossAmount, 0);

    return { total, pending, completed, totalValue, completedValue };
  }, [requests]);

  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState<'date' | 'value' | 'supplier'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Agrupar despesas por data de vencimento do cartão
  // Por enquanto usando dueDate, mas preparado para cardDueDate quando for adicionado
  const groupedByDueDate = useMemo(() => {
    const groups: Record<string, PaymentRequest[]> = {};
    
    requests.forEach((request) => {
      // Usar dueDate por enquanto, mas pode ser substituído por cardDueDate quando disponível
      const dueDate = request.dueDate ? new Date(request.dueDate).toISOString().split('T')[0] : 'Sem data';
      
      if (!groups[dueDate]) {
        groups[dueDate] = [];
      }
      groups[dueDate].push(request);
    });

    // Ordenar despesas dentro de cada grupo
    Object.keys(groups).forEach((date) => {
      groups[date].sort((a, b) => {
        if (sortBy === 'date') {
          const dateA = new Date(a.createdAt).getTime();
          const dateB = new Date(b.createdAt).getTime();
          return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
        } else if (sortBy === 'value') {
          const valueA = a.amount || a.grossAmount;
          const valueB = b.amount || b.grossAmount;
          return sortOrder === 'asc' ? valueA - valueB : valueB - valueA;
        } else {
          const supplierA = (a.supplierName || '').toLowerCase();
          const supplierB = (b.supplierName || '').toLowerCase();
          return sortOrder === 'asc' 
            ? supplierA.localeCompare(supplierB)
            : supplierB.localeCompare(supplierA);
        }
      });
    });

    // Ordenar grupos por data (mais recente primeiro)
    const sortedGroups = Object.entries(groups).sort(([dateA], [dateB]) => {
      if (dateA === 'Sem data') return 1;
      if (dateB === 'Sem data') return -1;
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    });

    return sortedGroups;
  }, [requests, sortBy, sortOrder]);

  // Expandir todos os grupos por padrão
  useEffect(() => {
    if (groupedByDueDate.length > 0 && expandedGroups.size === 0) {
      setExpandedGroups(new Set(groupedByDueDate.map(([date]) => date)));
    }
  }, [groupedByDueDate]);

  const toggleGroup = (date: string) => {
    setExpandedGroups((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(date)) {
        newSet.delete(date);
      } else {
        newSet.add(date);
      }
      return newSet;
    });
  };

  const isGroupExpanded = (date: string) => expandedGroups.has(date);

  // Verificar status da fatura (não usar "vencida" para despesas de cartão)
  // Despesas de cartão são faturas mensais, não devem ser marcadas como vencidas
  const getDateStatus = (dateString: string): 'current' | 'upcoming' | 'past' | 'no-date' => {
    if (dateString === 'Sem data') return 'no-date';
    const date = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);
    
    const diffTime = date.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Para despesas de cartão, não usar "vencida", apenas "passada", "atual" ou "futura"
    if (diffDays < 0) return 'past'; // Fatura passada (não "vencida")
    if (diffDays <= 7) return 'current'; // Fatura atual/próxima
    return 'upcoming'; // Fatura futura
  };

  const formatDate = (dateString: string): string => {
    if (dateString === 'Sem data') return 'Sem data';
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }).replace(/^\w/, (c) => c.toUpperCase());
  };

  const formatShortDate = (dateString: string): string => {
    if (dateString === 'Sem data') return 'Sem data';
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR');
  };

  const formatCardNumber = (lastDigits?: string | null): string => {
    if (!lastDigits) return '-';
    return `**** **** **** ${lastDigits}`;
  };

  const handleMarkInvoiceAsPaid = (dueDate: string, expenses: PaymentRequest[]) => {
    const unpaidExpenses = expenses.filter(e => e.status !== 'PAID' && e.status !== 'CLOSED');
    if (unpaidExpenses.length === 0) return;
    
    // Definir data padrão como hoje
    const today = new Date();
    const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    setPaymentDate(todayString);
    
    setInvoiceToMarkAsPaid({ dueDate, expenses });
  };

  const handleConfirmMarkAsPaid = async () => {
    if (!invoiceToMarkAsPaid || !paymentDate) {
      toast.error('Por favor, selecione uma data de pagamento.');
      return;
    }

    const { dueDate, expenses } = invoiceToMarkAsPaid;
    const unpaidExpenses = expenses.filter(e => e.status !== 'PAID' && e.status !== 'CLOSED');

    try {
      setMarkingInvoiceAsPaid(dueDate);
      await japFinanceApi.markCardInvoiceAsPaid(dueDate, paymentDate);
      toast.success(`Fatura de cartão marcada como paga com sucesso! ${unpaidExpenses.length} despesa(s) atualizada(s).`);
      setInvoiceToMarkAsPaid(null);
      setPaymentDate('');
      fetchRequests();
    } catch (error: any) {
      console.error(error);
      toast.error(error?.response?.data?.message || 'Não foi possível marcar a fatura como paga.');
    } finally {
      setMarkingInvoiceAsPaid(null);
    }
  };

  const emptyDescription = useMemo(() => {
    if (isLoading) return 'Buscando despesas de cartão...';
    if (statusFilter === 'pending') {
      return 'Nenhuma despesa de cartão pendente.';
    }
    if (statusFilter === 'completed') {
      return 'Nenhuma despesa de cartão concluída encontrada.';
    }
    return 'Nenhuma despesa de cartão encontrada para o filtro atual.';
  }, [statusFilter, isLoading]);

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-japhub-black">Despesas de Cartão</h1>
            <p className="text-sm text-japhub-gray-medium mt-1">
              Gerencie todas as compras registradas no cartão. Estas despesas não contabilizam em contas a pagar.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <FilterTabs
            tabs={STATUS_TABS}
            activeTab={statusFilter}
            onChange={(tabId) => setStatusFilter(tabId as StatusFilterKey)}
            className="flex-1 min-w-[200px]"
          />
          <SearchBar
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Buscar por centro de custo, fornecedor ou descrição..."
            className="flex-1 min-w-[200px]"
          />
        </div>
      </section>

      {!canViewAllRequests() && (
        <div className="rounded-lg border border-info-200 bg-info-50 p-3">
          <p className="text-sm text-info-800">
            <strong>Mostrando apenas suas despesas de cartão.</strong> Você só tem acesso às despesas que você criou.
          </p>
        </div>
      )}

      {/* Métricas */}
      <section className="grid gap-4 md:grid-cols-4">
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
          title="Concluídas"
          value={formatCurrencyBRL(summary.completedValue)}
          caption="Despesas já processadas"
          icon={<CreditCard className="h-8 w-8" />}
        />
      </section>

      {/* Controles de ordenação */}
      {requests.length > 0 && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-neutral-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-japhub-gray-medium">Ordenar por:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'date' | 'value' | 'supplier')}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm text-japhub-black focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
            >
              <option value="date">Data</option>
              <option value="value">Valor</option>
              <option value="supplier">Fornecedor</option>
            </select>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="text-japhub-gray-medium"
            >
              {sortOrder === 'asc' ? '↑ Crescente' : '↓ Decrescente'}
            </Button>
          </div>
          <div className="text-sm text-japhub-gray-medium">
            {groupedByDueDate.length} {groupedByDueDate.length === 1 ? 'grupo' : 'grupos'} de vencimento
          </div>
        </section>
      )}

      {requests.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={isLoading ? 'Carregando despesas...' : 'Nenhuma despesa de cartão encontrada'}
          description={emptyDescription}
        />
      ) : (
        <div className="space-y-6">
          {groupedByDueDate.map(([dueDate, expenses]) => {
            const groupTotal = expenses.reduce((sum, r) => sum + r.grossAmount, 0);
            const formattedDate = formatDate(dueDate);
            const dateStatus = getDateStatus(dueDate);
            const isExpanded = isGroupExpanded(dueDate);
            const unpaidExpenses = expenses.filter(e => e.status !== 'PAID' && e.status !== 'CLOSED');
            const hasUnpaidExpenses = unpaidExpenses.length > 0;
            const isInvoicePaid = !hasUnpaidExpenses && expenses.length > 0;
            
            // Encontrar a data de pagamento mais recente
            const paidExpenses = expenses.filter(e => e.status === 'PAID' || e.status === 'CLOSED');
            const paidDates = paidExpenses
              .map(e => {
                // Tentar encontrar a data de execução do schedule mais recente
                const paidSchedule = e.schedules?.find(s => s.status === 'PAID');
                return paidSchedule?.executedDate || null;
              })
              .filter(Boolean)
              .sort()
              .reverse();
            const mostRecentPaidDate = paidDates[0] ? new Date(paidDates[0]) : null;
            
            const statusColors = {
              past: isInvoicePaid ? 'border-success-300 bg-success-50' : 'border-neutral-300 bg-neutral-50',
              current: isInvoicePaid ? 'border-success-300 bg-success-50' : 'border-info-300 bg-info-50',
              upcoming: isInvoicePaid ? 'border-success-300 bg-success-50' : 'border-info-200 bg-info-50/50',
              'no-date': isInvoicePaid ? 'border-success-300 bg-success-50' : 'border-neutral-300 bg-neutral-50',
            };

            const statusLabels = {
              past: 'Fatura passada',
              current: 'Fatura atual',
              upcoming: 'Fatura futura',
              'no-date': 'Sem data',
            };
            
            return (
              <div key={dueDate} className="space-y-3">
                {/* Cabeçalho do grupo */}
                <button
                  onClick={() => toggleGroup(dueDate)}
                  className={clsx(
                    'w-full flex items-center justify-between rounded-lg border p-4 transition-colors hover:bg-neutral-50',
                    statusColors[dateStatus]
                  )}
                >
                  <div className="flex items-center gap-4 flex-1 text-left">
                    <div className={clsx(
                      'rounded-lg p-2',
                      dateStatus === 'past' ? 'bg-error-100 text-error-700' :
                      dateStatus === 'current' ? 'bg-warning-100 text-warning-700' :
                      dateStatus === 'upcoming' ? 'bg-info-100 text-info-700' :
                      'bg-neutral-100 text-neutral-700'
                    )}>
                      <Calendar className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-lg font-semibold text-japhub-black">
                          {formattedDate}
                        </h3>
                        {isInvoicePaid ? (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-success-200 text-success-800 flex items-center gap-1">
                            <Check className="h-3 w-3" />
                            Fatura Paga
                          </span>
                        ) : (
                          <span className={clsx(
                            'text-xs font-semibold px-2 py-0.5 rounded-full',
                            dateStatus === 'past' ? 'bg-error-200 text-error-800' :
                            dateStatus === 'current' ? 'bg-warning-200 text-warning-800' :
                            dateStatus === 'upcoming' ? 'bg-info-200 text-info-800' :
                            'bg-neutral-200 text-neutral-800'
                          )}>
                            {statusLabels[dateStatus]}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-japhub-gray-medium">
                        {expenses.length} {expenses.length === 1 ? 'despesa' : 'despesas'} • Total: <span className="font-semibold text-japhub-black">{formatCurrencyBRL(groupTotal)}</span>
                        {isInvoicePaid && mostRecentPaidDate && (
                          <span className="ml-2 text-success-700 font-medium">
                            • Paga em {mostRecentPaidDate.toLocaleDateString('pt-BR')}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isInvoicePaid ? (
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-success-100 text-success-700">
                        <Check className="h-4 w-4" />
                        <span className="text-sm font-medium">Fatura Paga</span>
                      </div>
                    ) : hasUnpaidExpenses ? (
                      <Button
                        variant="success"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkInvoiceAsPaid(dueDate, expenses);
                        }}
                        disabled={markingInvoiceAsPaid === dueDate}
                        isLoading={markingInvoiceAsPaid === dueDate}
                        title="Marcar fatura como paga"
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Marcar como paga
                      </Button>
                    ) : null}
                    {isExpanded ? (
                      <ChevronUp className="h-5 w-5 text-japhub-gray-medium" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-japhub-gray-medium" />
                    )}
                  </div>
                </button>

                {/* Tabela de despesas */}
                {isExpanded && (
                  <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
                    <table className="w-full">
                      <thead className="bg-japhub-gray-light border-b border-neutral-200">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Data
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Descrição/Item
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Cartão
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Fornecedor
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Centro de Custo
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Valor
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Status
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Ações
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200">
                        {expenses.map((request) => (
                          <tr
                            key={request.id}
                            className="hover:bg-japhub-gray-light/50 transition-colors"
                          >
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-japhub-black">
                              {formatShortDate(request.createdAt)}
                            </td>
                            <td className="px-4 py-3 text-sm text-japhub-black">
                              <div className="max-w-xs">
                                <p className="font-medium truncate">
                                  {request.expenseType || request.itemCategory || request.item || 'Sem descrição'}
                                </p>
                                {request.description && (
                                  <p className="text-xs text-japhub-gray-medium truncate mt-1">
                                    {request.description}
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-japhub-black">
                              <div className="flex items-center gap-2">
                                <CreditCard className="h-4 w-4 text-japhub-gray-medium" />
                                <span className="font-mono text-xs">
                                  {formatCardNumber(request.cardLastDigits)}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-japhub-black">
                              {request.supplierName || '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-japhub-black">
                              {request.costCenter}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-right text-japhub-black">
                              {formatCurrencyBRL(request.amount || request.grossAmount)}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <StatusBadge value={request.status} />
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-center">
                              <div className="flex items-center justify-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSelectedRequestForDetails(request)}
                                  className="text-info-600 hover:text-info-700"
                                  aria-label="Ver detalhes"
                                  title="Ver detalhes"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                {request.statusHistory && request.statusHistory.length > 0 && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setSelectedRequestForHistory(request)}
                                    className="text-japhub-gray-medium hover:text-japhub-black"
                                    aria-label="Ver histórico"
                                    title="Ver histórico"
                                  >
                                    <Clock className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <PaymentRequestDetailsModal
        request={selectedRequestForDetails}
        isOpen={!!selectedRequestForDetails}
        onClose={() => setSelectedRequestForDetails(null)}
      />

      <PaymentRequestHistoryModal
        request={selectedRequestForHistory}
        isOpen={!!selectedRequestForHistory}
        onClose={() => setSelectedRequestForHistory(null)}
      />

      {/* Modal para definir data de pagamento */}
      <OverlayModal
        isOpen={!!invoiceToMarkAsPaid}
        onClose={() => {
          setInvoiceToMarkAsPaid(null);
          setPaymentDate('');
        }}
        title="Marcar Fatura como Paga"
        size="md"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setInvoiceToMarkAsPaid(null);
                setPaymentDate('');
              }}
              disabled={markingInvoiceAsPaid === invoiceToMarkAsPaid?.dueDate}
            >
              Cancelar
            </Button>
            <Button
              variant="success"
              onClick={handleConfirmMarkAsPaid}
              disabled={!paymentDate || markingInvoiceAsPaid === invoiceToMarkAsPaid?.dueDate}
              isLoading={markingInvoiceAsPaid === invoiceToMarkAsPaid?.dueDate}
            >
              Confirmar Pagamento
            </Button>
          </>
        }
      >
        {invoiceToMarkAsPaid && (
          <div className="space-y-6">
            <div className="rounded-xl border border-info-200 bg-info-50 p-4">
              <h4 className="font-semibold text-japhub-black mb-2">Informações da Fatura</h4>
              <div className="space-y-1 text-sm text-japhub-gray-medium">
                <p>
                  <span className="font-medium">Data de vencimento:</span>{' '}
                  {formatDate(invoiceToMarkAsPaid.dueDate)}
                </p>
                <p>
                  <span className="font-medium">Despesas:</span>{' '}
                  {invoiceToMarkAsPaid.expenses.filter(e => e.status !== 'PAID' && e.status !== 'CLOSED').length}
                </p>
                <p>
                  <span className="font-medium">Valor total:</span>{' '}
                  <span className="font-semibold text-japhub-black">
                    {formatCurrencyBRL(
                      invoiceToMarkAsPaid.expenses
                        .filter(e => e.status !== 'PAID' && e.status !== 'CLOSED')
                        .reduce((sum, e) => sum + (e.amount || e.grossAmount), 0)
                    )}
                  </span>
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="paymentDate" className="block text-sm font-medium text-japhub-black">
                Data de Pagamento <span className="text-error-600">*</span>
              </label>
              <input
                id="paymentDate"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm text-japhub-black focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                required
              />
              <p className="text-xs text-japhub-gray-medium">
                Selecione a data em que a fatura foi efetivamente paga.
              </p>
            </div>

            <div className="rounded-xl border border-warning-200 bg-warning-50 p-4">
              <p className="text-sm text-warning-800">
                <strong>Atenção:</strong> Ao confirmar, o valor total da fatura será movido de{' '}
                <strong>comprometido</strong> para <strong>gasto</strong> no orçamento.
              </p>
            </div>
          </div>
        )}
      </OverlayModal>
    </div>
  );
};

