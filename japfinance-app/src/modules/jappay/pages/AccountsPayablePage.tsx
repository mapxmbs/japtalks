import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Clock4, CreditCard, Receipt, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import { japFinanceApi } from '../../../services/japFinanceApi';
import { PaymentRequest, PaymentRequestStatus, PaymentSchedule, ExecutePaymentPayload, ListPaymentRequestsQuery } from '../../../services/types';
import { PaymentRequestCard } from '../../../components/requests/PaymentRequestCard';
import { CollapsibleRequestCard } from '../../../components/requests/CollapsibleRequestCard';
import { PaymentRequestCardSkeleton } from '../../../components/requests/PaymentRequestCardSkeleton';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { MetricCard } from '../../../components/ui/MetricCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SearchBar } from '../../../components/ui/SearchBar';
import { FilterTabs, FilterTab } from '../../../components/ui/FilterTabs';
import { CardPagination } from '../../../components/ui/CardPagination';
import { AdvancedFilters } from '../../../components/filters/AdvancedFilters';
import { ReportGenerator } from '../../../components/reports/ReportGenerator';
import { formatCurrencyBRL, formatDateLocal } from '../../../utils/transformers';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';
import { PaymentRequestHistoryModal } from '../../../components/requests/PaymentRequestHistoryModal';
import { FileUpload, UploadedFile } from '../../../components/ui/FileUpload';

const ACCOUNTS_PAYABLE_STATUSES: PaymentRequestStatus[] = ['AWAITING_SCHEDULING', 'SCHEDULED', 'PAID', 'CLOSED'];

type AccountsPayableTabKey = 'pending' | 'completed';

export const AccountsPayablePage = () => {
  // Funções helper para conversão segura de datas (evita problemas de timezone)
  const createLocalDate = (dateString: string): Date => {
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day); // month é 0-indexed, cria no timezone local
  };

  // Converter data local (YYYY-MM-DD) para ISO string preservando o dia
  const localDateStringToISO = (dateString: string): string => {
    // Se já for uma ISO string, retornar como está
    if (dateString.includes('T')) {
      return dateString;
    }
    // Se for apenas YYYY-MM-DD, converter para ISO preservando o dia
    const localDate = createLocalDate(dateString);
    const year = localDate.getFullYear();
    const month = String(localDate.getMonth() + 1).padStart(2, '0');
    const day = String(localDate.getDate()).padStart(2, '0');
    // Usar meio-dia no timezone local para evitar mudança de dia
    return `${year}-${month}-${day}T12:00:00.000Z`;
  };
  const [searchParams, setSearchParams] = useSearchParams();
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [summaryData, setSummaryData] = useState<{
    total: number;
    totalAmount: number;
    countsByStatus: Array<{ status: string; count: number; amount: number }>;
  } | null>(null);
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [selectedRequestForHistory, setSelectedRequestForHistory] = useState<PaymentRequest | null>(null);
  const [selectedRequestForPayment, setSelectedRequestForPayment] = useState<PaymentRequest | null>(null);
  const [scheduleToExecute, setScheduleToExecute] = useState<PaymentSchedule | null>(null);
  const [paymentAttachments, setPaymentAttachments] = useState<UploadedFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [tabFilter, setTabFilter] = useState<AccountsPayableTabKey>('pending');
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState<string>('dueDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [advancedFilters, setAdvancedFilters] = useState<Partial<ListPaymentRequestsQuery>>({});
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showReportGenerator, setShowReportGenerator] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  const hasInitialExpandedCard = useRef(false);

  const {
    register: registerPayment,
    handleSubmit: handleSubmitPayment,
    reset: resetPayment,
    setValue: setPaymentValue,
    formState: { isSubmitting: isMarkingAsPaid },
  } = useForm<ExecutePaymentPayload>({
    defaultValues: {
      executedDate: new Date().toISOString().substring(0, 10),
      status: 'PAID',
    },
  });

  const fetchRequests = useCallback(async (page: number = 1) => {
    try {
      setIsLoading(true);
      
      // Determinar statuses baseado na aba selecionada para otimizar a query do backend
      let statusFilter: PaymentRequestStatus[] = [];
      if (tabFilter === 'pending') {
        // Para aba "Pendente", buscar apenas SCHEDULED (já programado)
        statusFilter = ['SCHEDULED'];
      } else {
        // Para aba "Concluído", buscar PAID e CLOSED
        statusFilter = ['PAID', 'CLOSED'];
      }
      
      // Buscar lista paginada e resumo em paralelo (otimização)
      const [response, summary] = await Promise.all([
        japFinanceApi.listRequests({
          status: statusFilter,
          page,
          limit: 20,
          search: searchTerm || undefined,
          excludePaymentMethod: 'CARD',
          sortBy: sortBy || 'dueDate',
          sortOrder: sortBy ? sortOrder : 'asc',
          ...advancedFilters,
        }),
        // Buscar resumo para totais/abas (substitui o loop paginado)
        japFinanceApi.getRequestsSummary({
          status: ACCOUNTS_PAYABLE_STATUSES,
          search: searchTerm || undefined,
          dueStart: advancedFilters.dueStart || undefined,
          dueEnd: advancedFilters.dueEnd || undefined,
          createdStart: advancedFilters.createdStart || undefined,
          createdEnd: advancedFilters.createdEnd || undefined,
          excludePaymentMethod: 'CARD',
          ...advancedFilters,
        })
      ]);
      
      // Filtrar para incluir solicitações já programadas (SCHEDULED) ou concluídas (PAID/CLOSED)
      const filteredData = response.data.filter((request) => {
        if (tabFilter === 'pending' && request.status === 'SCHEDULED') {
          if (request.installments && request.installments.length > 0) {
            const unpaidInstallments = request.installments.filter(i => !i.paidAt);
            return unpaidInstallments.length > 0;
          }
          return true;
        }
        if (tabFilter === 'completed' && (request.status === 'PAID' || request.status === 'CLOSED')) {
          if (request.installments && request.installments.length > 0) {
            const unpaidInstallments = request.installments.filter(i => !i.paidAt);
            return unpaidInstallments.length === 0;
          }
          return true;
        }
        return false;
      });
      
      setRequests(filteredData);
      setTotal(response.pagination?.total || filteredData.length);
      
      // Usar os dados do summary para as métricas (já foi buscado em paralelo)
      setSummaryData(summary);
      
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar contas a pagar.');
    } finally {
      setIsLoading(false);
    }
  }, [tabFilter, searchTerm, advancedFilters, sortBy, sortOrder]);

  useEffect(() => {
    if (requests.length > 0 && !hasInitialExpandedCard.current) {
      hasInitialExpandedCard.current = true;
      setExpandedCards((prev) => new Set(prev).add(requests[0].id));
    }
  }, [requests.length]);

  // Função para buscar todos os dados para relatório (ignorando paginação)
  const fetchAllDataForReport = useCallback(async (): Promise<PaymentRequest[]> => {
    const allRequests: PaymentRequest[] = [];
    let currentPageNum = 1;
    let hasMore = true;
    const maxLimit = 100;

    try {
      while (hasMore) {
        const response = await japFinanceApi.listRequests({
          status: ACCOUNTS_PAYABLE_STATUSES,
          page: currentPageNum,
          limit: maxLimit,
          search: searchTerm || undefined,
          dueStart: advancedFilters.dueStart || undefined,
          dueEnd: advancedFilters.dueEnd || undefined,
          createdStart: advancedFilters.createdStart || undefined,
          createdEnd: advancedFilters.createdEnd || undefined,
          excludePaymentMethod: 'CARD',
          sortBy: sortBy || 'dueDate',
          sortOrder: sortBy ? sortOrder : 'asc',
          ...advancedFilters,
        });

        // Aplicar os mesmos filtros de lógica de negócio
        const filteredData = response.data.filter((request) => {
          if (request.installments && request.installments.length > 0) {
            const unpaidInstallments = request.installments.filter(i => !i.paidAt);
            if (unpaidInstallments.length > 0) {
              return request.status === 'SCHEDULED';
            }
            return request.status === 'PAID' || request.status === 'CLOSED';
          }
          return ACCOUNTS_PAYABLE_STATUSES.includes(request.status);
        });

        // Filtrar por aba selecionada
        let filteredByTab: PaymentRequest[] = [];
        if (tabFilter === 'pending') {
          filteredByTab = filteredData.filter((item) => {
            if (item.installments && item.installments.length > 0) {
              const unpaidInstallments = item.installments.filter(i => !i.paidAt);
              return unpaidInstallments.length > 0 && item.status === 'SCHEDULED';
            }
            return item.status === 'SCHEDULED';
          });
        } else {
          filteredByTab = filteredData.filter((item) => {
            if (item.installments && item.installments.length > 0) {
              const unpaidInstallments = item.installments.filter(i => !i.paidAt);
              return unpaidInstallments.length === 0 && (item.status === 'PAID' || item.status === 'CLOSED');
            }
            return item.status === 'PAID' || item.status === 'CLOSED';
          });
        }

        allRequests.push(...filteredByTab);
        const totalPages = Math.ceil((response.pagination?.total || 0) / maxLimit);
        hasMore = currentPageNum < totalPages && response.data.length === maxLimit;
        currentPageNum++;

        // OTIMIZAÇÃO: Limitar a 500 itens para relatórios (melhor performance)
        if (allRequests.length >= 500) {
          hasMore = false;
        }
      }

      return allRequests;
    } catch (error) {
      console.error('Erro ao buscar todos os dados para relatório:', error);
      toast.error('Erro ao carregar dados para relatório.');
      return [];
    }
  }, [tabFilter, searchTerm, advancedFilters, sortBy, sortOrder]);

  // Calcular totais para as abas usando o summary da API
  const tabCounts = useMemo(() => {
    if (!summaryData?.countsByStatus) {
      return { pending: 0, completed: 0 };
    }
    
    // Contar por status do summary da API
    const scheduledCount = summaryData.countsByStatus.find(s => s.status === 'SCHEDULED')?.count || 0;
    const paidCount = summaryData.countsByStatus.find(s => s.status === 'PAID')?.count || 0;
    const closedCount = summaryData.countsByStatus.find(s => s.status === 'CLOSED')?.count || 0;
    
    return { 
      pending: scheduledCount,  // Solicitações SCHEDULED
      completed: paidCount + closedCount  // Solicitações PAID ou CLOSED
    };
  }, [summaryData]);

  const accountsPayableTabsWithCounts: FilterTab[] = useMemo(() => [
    { id: 'pending', label: 'Pendente', variant: 'warning', count: tabCounts.pending },
    { id: 'completed', label: 'Concluído', variant: 'success', count: tabCounts.completed },
  ], [tabCounts]);

  useEffect(() => {
    setCurrentPage(1);
    fetchRequests(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabFilter, searchTerm, advancedFilters, sortBy, sortOrder]);

  // Abrir modal de detalhes se houver requestId na query string (vindo de notificação)
  useEffect(() => {
    const requestId = searchParams.get('requestId');
    if (requestId && requests.length > 0) {
      const request = requests.find(r => r.id === requestId);
      if (request) {
        setSelectedRequestForDetails(request);
        // Limpar query param após abrir o modal
        const newSearchParams = new URLSearchParams(searchParams);
        newSearchParams.delete('requestId');
        setSearchParams(newSearchParams, { replace: true });
      }
    }
  }, [searchParams, requests, setSearchParams]);

  const openMarkAsPaid = async (request: PaymentRequest) => {
    try {
      // Buscar dados completos para garantir que temos todas as schedules e parcelas
      const full = await japFinanceApi.getRequest(request.id);
      if (!full) {
        toast.error('Não foi possível carregar a solicitação.');
        return;
      }

      // Encontrar todas as schedules pendentes
      const pendingSchedules = full.schedules?.filter((s: PaymentSchedule) => 
        s.status === 'SCHEDULED' || s.status === 'PENDING'
      ) || [];

      if (pendingSchedules.length === 0) {
        toast.error('Nenhuma programação pendente encontrada para executar.');
        return;
      }

      let schedule: PaymentSchedule | undefined;

      // Se tem parcelas, encontrar a schedule da próxima parcela pendente
      if (full.installments && full.installments.length > 0) {
        const unpaidInstallments = full.installments.filter(i => !i.paidAt);
        if (unpaidInstallments.length > 0) {
          // Ordenar parcelas por data de vencimento
          const sortedInstallments = unpaidInstallments.sort((a, b) => {
            const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
            const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
            return dateA - dateB;
          });

          // Encontrar schedule da próxima parcela
          const nextInstallment = sortedInstallments[0];
          schedule = pendingSchedules.find(s => (s as any).installmentId === nextInstallment.id);

          // Se não encontrou schedule específica, usar a primeira pendente
          if (!schedule && pendingSchedules.length > 0) {
            schedule = pendingSchedules[0];
          }
        }
      } else {
        // Sem parcelas, usar primeira schedule pendente
        schedule = pendingSchedules[0];
      }

      setSelectedRequestForPayment(full);
      setScheduleToExecute(schedule || null);
      resetPayment({
        executedDate: new Date().toISOString().substring(0, 10),
        status: 'PAID',
        notes: '',
      });
      setPaymentAttachments([]);
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível carregar a programação.');
    }
  };

  const onMarkAsPaid = handleSubmitPayment(async (payload) => {
    if (!selectedRequestForPayment) return;
    
    try {
      // Se tiver schedule, executar o pagamento via schedule
      if (scheduleToExecute) {
        await japFinanceApi.executePayment(scheduleToExecute.id, {
          ...payload,
          executedDate: payload.executedDate
            ? localDateStringToISO(payload.executedDate)
            : undefined,
          attachmentIds: paymentAttachments.map((f) => f.id),
        });
      } else {
        // Se não tiver schedule, criar uma e executar
        // Primeiro criar a schedule
        const schedule = await japFinanceApi.schedulePayment(selectedRequestForPayment.id, {
          paymentMethod: selectedRequestForPayment.paymentMethod || 'PIX',
          scheduledDate: payload.executedDate
            ? localDateStringToISO(payload.executedDate)
            : new Date().toISOString(),
          notes: payload.notes || '',
          bankName: selectedRequestForPayment.bankName || undefined,
          account: selectedRequestForPayment.account || undefined,
          agency: selectedRequestForPayment.agency || undefined,
          pixKey: selectedRequestForPayment.pixKey || undefined,
        });
        
        // Depois executar
        await japFinanceApi.executePayment(schedule.id, {
          ...payload,
          executedDate: payload.executedDate
            ? localDateStringToISO(payload.executedDate)
            : undefined,
          attachmentIds: paymentAttachments.map((f) => f.id),
        });
      }
      
      toast.success('Pagamento marcado como pago com sucesso.');
      setSelectedRequestForPayment(null);
      setScheduleToExecute(null);
      setPaymentAttachments([]);
      resetPayment();
      // Recarregar lista para atualizar status e parcelas pagas
      await fetchRequests(currentPage);
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível marcar como pago.');
    }
  });

  const summary = useMemo(() => {
    // Usar summaryData da API para calcular métricas corretas
    if (!summaryData?.countsByStatus) {
      return { awaiting: 0, scheduled: 0, totalValue: 0 };
    }
    
    // Buscar contagens por status
    const awaitingData = summaryData.countsByStatus.find(s => s.status === 'AWAITING_SCHEDULING');
    const scheduledData = summaryData.countsByStatus.find(s => s.status === 'SCHEDULED');
    
    const awaiting = awaitingData?.count || 0;
    const scheduled = scheduledData?.count || 0;
    // O valor total é a soma dos valores das solicitações SCHEDULED (pendentes de pagamento)
    const totalValue = scheduledData?.amount || 0;
    
    return { 
      awaiting, 
      scheduled, 
      totalValue 
    };
  }, [summaryData]);

  return (
    <div className="space-y-8">
      {/* Abas de filtro */}
      <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex-1">
          <SearchBar
            placeholder="Buscar por ID, fornecedor, CNPJ, item, categoria..."
            value={searchTerm}
            onChange={setSearchTerm}
          />
        </div>
        <div className="w-full md:w-auto">
          <FilterTabs
            tabs={accountsPayableTabsWithCounts}
            activeTab={tabFilter}
            onChange={(id) => setTabFilter(id as AccountsPayableTabKey)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowAdvancedFilters(true)}
          >
            Filtros
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowReportGenerator(true)}
            title="Gerar relatório"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span className="ml-2 hidden sm:inline">Relatório</span>
          </Button>
        </div>
        <AdvancedFilters
          filters={advancedFilters}
          onApply={(filters) => {
            setAdvancedFilters(filters);
            setShowAdvancedFilters(false);
          }}
          onClear={() => {
            setAdvancedFilters({});
          }}
          isOpen={showAdvancedFilters}
          onClose={() => setShowAdvancedFilters(false)}
        />
      </section>

      {/* Métricas */}
      <section className="grid gap-6 md:grid-cols-3">
        <MetricCard
          title="Aguardando programação"
          value={`${summary.awaiting}`}
          caption="Solicitações prontas para definir forma de pagamento e data."
          icon={<Clock4 className="h-8 w-8" />}
        />
        <MetricCard
          title="Pagamentos programados"
          value={`${summary.scheduled}`}
          caption="Pagamentos com data definida aguardando execução."
          icon={<CreditCard className="h-8 w-8" />}
        />
        <MetricCard
          title="Valor total"
          value={formatCurrencyBRL(summary.totalValue)}
          caption="Somatório de todas as contas a pagar."
          icon={<Receipt className="h-8 w-8" />}
        />
      </section>

      {/* Lista de solicitações */}
      {isLoading && requests.length === 0 ? (
        <PaymentRequestCardSkeleton count={5} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Nenhuma conta a pagar encontrada"
          description="Não há contas a pagar no momento."
        />
      ) : (
        <>
          {/* Loading indicator quando troca de página */}
          {isLoading && requests.length > 0 && (
            <div className="flex items-center justify-center py-3 text-sm text-gray-500 bg-gray-50 rounded-lg border border-gray-200">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-japhub-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Carregando...
            </div>
          )}
          <div className={`space-y-4 ${isLoading ? 'opacity-50 pointer-events-none' : ''}`}>
            {requests.map((request) => {
              const isExpanded = expandedCards.has(request.id);
              return (
                <CollapsibleRequestCard
                  key={request.id}
                  request={request}
                  expanded={isExpanded}
                  onToggle={() => {
                    setExpandedCards((prev) => {
                      const next = new Set(prev);
                      if (next.has(request.id)) next.delete(request.id);
                      else next.add(request.id);
                      return next;
                    });
                  }}
                >
                  <PaymentRequestCard
                    request={request}
                    onSchedule={() => openMarkAsPaid(request)}
                    onExecute={() => openMarkAsPaid(request)}
                    onOpenDetails={() => setSelectedRequestForDetails(request)}
                    onViewHistory={(req) => {
                      setSelectedRequestForHistory(req);
                    }}
                    hidePrimaryAction={false}
                    viewContext="payable"
                  />
                </CollapsibleRequestCard>
              );
            })}
          </div>
          
          {/* Paginação */}
          {total > 0 && (
            <CardPagination
              page={currentPage}
              limit={20}
              total={total}
              onPageChange={(newPage) => {
                setCurrentPage(newPage);
                fetchRequests(newPage);
              }}
            />
          )}
        </>
      )}

      {/* Modal para marcar como pago */}
      <OverlayModal
        isOpen={!!selectedRequestForPayment}
        onClose={() => {
          setSelectedRequestForPayment(null);
          setScheduleToExecute(null);
          setPaymentAttachments([]);
          resetPayment();
        }}
        title="Marcar como Pago"
      >
        {selectedRequestForPayment && (
          <form onSubmit={onMarkAsPaid} className="space-y-6">
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-japhub-text mb-1">Solicitação</p>
                <p className="text-sm text-japhub-gray-medium">
                  {selectedRequestForPayment.expenseType || selectedRequestForPayment.itemCategory || 'Solicitação'}
                </p>
                <p className="text-xs text-japhub-gray-medium">
                  {formatCurrencyBRL(selectedRequestForPayment.amount || 0)} • {selectedRequestForPayment.costCenter}
                </p>
              </div>

              {scheduleToExecute && (
                <div>
                  <p className="text-sm font-medium text-japhub-text mb-1">Programação</p>
                  <p className="text-sm text-japhub-gray-medium">
                    Data programada: {formatDateLocal(scheduleToExecute.scheduledDate)}
                  </p>
                  <p className="text-sm text-japhub-gray-medium">
                    Método: {scheduleToExecute.paymentMethod}
                  </p>
                  {scheduleToExecute.installmentId && selectedRequestForPayment.installments && selectedRequestForPayment.installments.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <p className="text-xs font-semibold text-japhub-gray-medium uppercase mb-2">
                        Parcela a ser paga
                      </p>
                      {(() => {
                        const installment = selectedRequestForPayment.installments?.find(i => i.id === scheduleToExecute.installmentId);
                        if (!installment) return null;
                        return (
                          <div className="space-y-1">
                            <p className="text-sm text-japhub-text">
                              <span className="font-semibold">
                                {installment.isDownPayment ? 'Entrada' : `${installment.installmentNumber}ª Parcela`}
                              </span>
                            </p>
                            {installment.dueDate && (
                              <p className="text-xs text-japhub-gray-medium">
                                Vencimento original: {formatDateLocal(installment.dueDate)}
                              </p>
                            )}
                            <div className="mt-2">
                              <label className="block text-sm font-medium text-japhub-text mb-1">
                                Valor a pagar
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                defaultValue={Number(installment.amount)}
                                {...registerPayment('paidAmount', { valueAsNumber: true })}
                                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20"
                              />
                              <p className="text-xs text-japhub-gray-medium mt-1">
                                Valor original: {formatCurrencyBRL(installment.amount)}
                              </p>
                            </div>
                            {selectedRequestForPayment.installments && selectedRequestForPayment.installments.length > 1 && (
                              <p className="text-xs text-warning-600 font-medium mt-2">
                                Você está pagando apenas esta parcela. A solicitação permanecerá pendente até que todas as parcelas sejam pagas.
                              </p>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-japhub-text mb-2">
                  Data de pagamento *
                </label>
                <input
                  type="date"
                  {...registerPayment('executedDate', { required: true })}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-japhub-text mb-2">
                  Observações
                </label>
                <textarea
                  {...registerPayment('notes')}
                  rows={3}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20"
                  placeholder="Observações sobre o pagamento..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-japhub-text mb-2">
                  Comprovante de pagamento
                </label>
                <FileUpload
                  onFilesUploaded={setPaymentAttachments}
                  maxFiles={5}
                  acceptedTypes={['image/*', 'application/pdf']}
                  label="Anexar comprovantes de pagamento"
                />
              </div>
            </div>

            <div className="flex gap-3 justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setSelectedRequestForPayment(null);
                  setScheduleToExecute(null);
                  setPaymentAttachments([]);
                  resetPayment();
                }}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isMarkingAsPaid}>
                {isMarkingAsPaid ? 'Marcando...' : 'Marcar como Pago'}
              </Button>
            </div>
          </form>
        )}
      </OverlayModal>

      {/* Modal de detalhes */}
      <PaymentRequestDetailsModal
        request={selectedRequestForDetails}
        isOpen={!!selectedRequestForDetails}
        onClose={() => setSelectedRequestForDetails(null)}
      />

      {/* Modal de histórico */}
      {selectedRequestForHistory && (
        <PaymentRequestHistoryModal
          request={selectedRequestForHistory}
          isOpen={!!selectedRequestForHistory}
          onClose={() => setSelectedRequestForHistory(null)}
        />
      )}

      {/* Modal de relatório */}
      <ReportGenerator
        data={requests}
        isOpen={showReportGenerator}
        onClose={() => setShowReportGenerator(false)}
        fetchAllData={fetchAllDataForReport}
      />
    </div>
  );
};

