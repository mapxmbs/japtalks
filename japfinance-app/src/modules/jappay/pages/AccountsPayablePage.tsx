import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Clock4, CreditCard, Receipt, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import { japFinanceApi } from '../../../services/japFinanceApi';
import { PaymentRequest, PaymentRequestStatus, PaymentSchedule, ExecutePaymentPayload, ListPaymentRequestsQuery } from '../../../services/types';
import { PaymentRequestCard } from '../../../components/requests/PaymentRequestCard';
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

const ACCOUNTS_PAYABLE_STATUSES: PaymentRequestStatus[] = ['SCHEDULED', 'PAID', 'CLOSED'];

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
  const [allRequests, setAllRequests] = useState<PaymentRequest[]>([]);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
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

  const {
    register: registerPayment,
    handleSubmit: handleSubmitPayment,
    reset: resetPayment,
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
      
      const response = await japFinanceApi.listRequests({
        status: statusFilter,
        page,
        limit: 20,
        search: searchTerm || undefined,
        excludePaymentMethod: 'CARD', // Excluir despesas de cartão (são faturas mensais, não entram no fluxo de pagamento)
        sortBy: sortBy || 'dueDate',
        sortOrder: sortBy ? sortOrder : 'asc',
        ...advancedFilters,
      });
      
      // Filtrar para incluir solicitações já programadas (SCHEDULED) ou concluídas (PAID/CLOSED)
      // AWAITING_SCHEDULING deve aparecer apenas em "Programação de Pagamentos"
      const filteredData = response.data.filter((request) => {
        // Primeiro, verificar se o status da solicitação já corresponde ao filtro da aba
        // Para aba "Pendente", incluir se status é SCHEDULED
        if (tabFilter === 'pending' && request.status === 'SCHEDULED') {
          // Se tem parcelas, verificar se há parcelas não pagas
          if (request.installments && request.installments.length > 0) {
            const unpaidInstallments = request.installments.filter(i => !i.paidAt);
            return unpaidInstallments.length > 0;
          }
          return true;
        }
        // Para aba "Concluído", incluir se status é PAID ou CLOSED
        if (tabFilter === 'completed' && (request.status === 'PAID' || request.status === 'CLOSED')) {
          // Se tem parcelas, verificar se todas foram pagas
          if (request.installments && request.installments.length > 0) {
            const unpaidInstallments = request.installments.filter(i => !i.paidAt);
            return unpaidInstallments.length === 0;
          }
          return true;
        }
        return false;
      });
      
      setRequests(filteredData);
      // Usar o total do backend como aproximação (pode ser ajustado se necessário)
      setTotal(response.pagination?.total || filteredData.length);
      
      // Buscar todos os dados para calcular totais das abas (com paginação para garantir todos os dados)
      const allData: PaymentRequest[] = [];
      let currentPageNum = 1;
      let hasMore = true;
      const maxLimit = 100;

      while (hasMore) {
        const allDataResponse = await japFinanceApi.listRequests({
          status: ACCOUNTS_PAYABLE_STATUSES,
          page: currentPageNum,
          limit: maxLimit,
          search: searchTerm || undefined,
          dueStart: advancedFilters.dueStart || undefined,
          dueEnd: advancedFilters.dueEnd || undefined,
          createdStart: advancedFilters.createdStart || undefined,
          createdEnd: advancedFilters.createdEnd || undefined,
          excludePaymentMethod: 'CARD',
          ...advancedFilters,
        });

        allData.push(...allDataResponse.data);
        
        const totalPages = Math.ceil((allDataResponse.pagination?.total || 0) / maxLimit);
        hasMore = currentPageNum < totalPages && allDataResponse.data.length === maxLimit;
        currentPageNum++;

        // Limite de segurança para evitar loops infinitos
        if (allData.length >= 10000) {
          hasMore = false;
        }
      }
      
      const allFilteredData = allData.filter((request) => {
        if (request.installments && request.installments.length > 0) {
          const unpaidInstallments = request.installments.filter(i => !i.paidAt);
          if (unpaidInstallments.length > 0) {
            return request.status === 'SCHEDULED';
          }
          return request.status === 'PAID' || request.status === 'CLOSED';
        }
        return ACCOUNTS_PAYABLE_STATUSES.includes(request.status);
      });
      
      setAllRequests(allFilteredData);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar contas a pagar.');
    } finally {
      setIsLoading(false);
    }
  }, [tabFilter, searchTerm, advancedFilters, sortBy, sortOrder]);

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

        if (allRequests.length >= 10000) {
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

  // Calcular totais para as abas
  const tabCounts = useMemo(() => {
    const pending = allRequests.filter((item) => {
      // Se tem parcelas, verificar se há parcelas não pagas
      if (item.installments && item.installments.length > 0) {
        const unpaidInstallments = item.installments.filter(i => !i.paidAt);
        // Só contar como pendente se tem parcelas não pagas E está em SCHEDULED (já programado)
        return unpaidInstallments.length > 0 && item.status === 'SCHEDULED';
      }
      // Para solicitações sem parcelas, apenas SCHEDULED (já programado)
      // AWAITING_SCHEDULING deve aparecer apenas em "Programação de Pagamentos"
      return item.status === 'SCHEDULED';
    }).length;
    
    const completed = allRequests.filter((item) => {
      // Se tem parcelas, só contar como concluído se TODAS foram pagas
      if (item.installments && item.installments.length > 0) {
        const unpaidInstallments = item.installments.filter(i => !i.paidAt);
        return unpaidInstallments.length === 0 && (item.status === 'PAID' || item.status === 'CLOSED');
      }
      // Para solicitações sem parcelas, usar filtro de status padrão
      return item.status === 'PAID' || item.status === 'CLOSED';
    }).length;
    
    return { pending, completed };
  }, [allRequests]);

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
    if (requestId && allRequests.length > 0) {
      const request = allRequests.find(r => r.id === requestId);
      if (request) {
        setSelectedRequestForDetails(request);
        // Limpar query param após abrir o modal
        const newSearchParams = new URLSearchParams(searchParams);
        newSearchParams.delete('requestId');
        setSearchParams(newSearchParams, { replace: true });
      }
    }
  }, [searchParams, allRequests, setSearchParams]);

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
    // Usar allRequests para calcular métricas corretas (todos os dados, não apenas a página atual)
    // Para esta página, não há "Aguardando programação" - apenas SCHEDULED, PAID e CLOSED
    const scheduled = allRequests.filter((item) => {
      if (item.status === 'SCHEDULED') {
        // Se tem parcelas, verificar se há parcelas não pagas
        if (item.installments && item.installments.length > 0) {
          const unpaidInstallments = item.installments.filter(i => !i.paidAt);
          return unpaidInstallments.length > 0;
        }
        return true;
      }
      return false;
    }).length;
    
    // Valor total: somar todas as solicitações pendentes (SCHEDULED com parcelas não pagas)
    const totalValue = allRequests.reduce((acc, curr) => {
      // Incluir apenas solicitações SCHEDULED (pendentes de pagamento)
      if (curr.status === 'SCHEDULED') {
        // Se tem parcelas, verificar se há parcelas não pagas
        if (curr.installments && curr.installments.length > 0) {
          const unpaidInstallments = curr.installments.filter(i => !i.paidAt);
          if (unpaidInstallments.length > 0) {
            // Somar apenas o valor das parcelas não pagas
            const unpaidAmount = unpaidInstallments.reduce((sum, inst) => sum + inst.amount, 0);
            return acc + unpaidAmount;
          }
          return acc;
        }
        // Sem parcelas, somar o valor total da solicitação
        return acc + (curr.grossAmount || curr.amount || 0);
      }
      return acc;
    }, 0);
    
    return { 
      awaiting: 0, // Não há "Aguardando programação" nesta página
      scheduled, 
      totalValue 
    };
  }, [allRequests]);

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
            variant="info"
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
          <div className="grid gap-6">
            {requests.map((request) => (
              <PaymentRequestCard
                key={request.id}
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
            ))}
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
                <p className="text-sm font-medium text-japhub-black mb-1">Solicitação</p>
                <p className="text-sm text-japhub-gray-medium">
                  {selectedRequestForPayment.expenseType || selectedRequestForPayment.itemCategory || 'Solicitação'}
                </p>
                <p className="text-xs text-japhub-gray-medium">
                  {formatCurrencyBRL(selectedRequestForPayment.amount || 0)} • {selectedRequestForPayment.costCenter}
                </p>
              </div>

              {scheduleToExecute && (
                <div>
                  <p className="text-sm font-medium text-japhub-black mb-1">Programação</p>
                  <p className="text-sm text-japhub-gray-medium">
                    Data programada: {formatDateLocal(scheduleToExecute.scheduledDate)}
                  </p>
                  <p className="text-sm text-japhub-gray-medium">
                    Método: {scheduleToExecute.paymentMethod}
                  </p>
                  {/* Mostrar informações da parcela se houver */}
                  {scheduleToExecute.installmentId && selectedRequestForPayment.installments && selectedRequestForPayment.installments.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-neutral-200">
                      <p className="text-xs font-semibold text-japhub-gray-medium uppercase mb-2">
                        Parcela a ser paga
                      </p>
                      {(() => {
                        const installment = selectedRequestForPayment.installments?.find(i => i.id === scheduleToExecute.installmentId);
                        if (!installment) return null;
                        return (
                          <div className="space-y-1">
                            <p className="text-sm text-japhub-black">
                              <span className="font-semibold">
                                {installment.isDownPayment ? 'Entrada' : `${installment.installmentNumber}ª Parcela`}
                              </span>
                              {' • '}
                              <span className="text-info-600 font-bold">
                                {formatCurrencyBRL(installment.amount)}
                              </span>
                            </p>
                            {installment.dueDate && (
                              <p className="text-xs text-japhub-gray-medium">
                                Vencimento original: {formatDateLocal(installment.dueDate)}
                              </p>
                            )}
                            {selectedRequestForPayment.installments && selectedRequestForPayment.installments.length > 1 && (
                              <p className="text-xs text-warning-600 font-medium mt-2">
                                ⚠️ Você está pagando apenas esta parcela. A solicitação permanecerá pendente até que todas as parcelas sejam pagas.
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
                <label className="block text-sm font-medium text-japhub-black mb-2">
                  Data de pagamento *
                </label>
                <input
                  type="date"
                  {...registerPayment('executedDate', { required: true })}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-japhub-black mb-2">
                  Observações
                </label>
                <textarea
                  {...registerPayment('notes')}
                  rows={3}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                  placeholder="Observações sobre o pagamento..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-japhub-black mb-2">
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

