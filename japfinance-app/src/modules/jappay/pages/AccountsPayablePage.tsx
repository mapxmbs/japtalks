import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { flushSync } from 'react-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Clock4, CreditCard, Receipt, CheckCircle2, Filter } from 'lucide-react';
import { japFinanceApi } from '../../../services/japFinanceApi';
import { PaymentRequest, PaymentRequestStatus, PaymentSchedule, ExecutePaymentPayload } from '../../../services/types';
import { PaymentRequestCard } from '../../../components/requests/PaymentRequestCard';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { MetricCard } from '../../../components/ui/MetricCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SearchBar } from '../../../components/ui/SearchBar';
import { FilterTabs, FilterTab } from '../../../components/ui/FilterTabs';
import { DateRangePicker } from '../../../components/ui/DateRangePicker';
import { formatCurrencyBRL } from '../../../utils/transformers';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';
import { PaymentRequestHistoryModal } from '../../../components/requests/PaymentRequestHistoryModal';
import { FileUpload, UploadedFile } from '../../../components/ui/FileUpload';

const ACCOUNTS_PAYABLE_STATUSES: PaymentRequestStatus[] = ['AWAITING_SCHEDULING', 'SCHEDULED', 'PAID'];

type AccountsPayableTabKey = 'pending' | 'completed';

export const AccountsPayablePage = () => {
  const [allRequests, setAllRequests] = useState<PaymentRequest[]>([]);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [selectedRequestForHistory, setSelectedRequestForHistory] = useState<PaymentRequest | null>(null);
  const [selectedRequestForPayment, setSelectedRequestForPayment] = useState<PaymentRequest | null>(null);
  const [scheduleToExecute, setScheduleToExecute] = useState<PaymentSchedule | null>(null);
  const [paymentAttachments, setPaymentAttachments] = useState<UploadedFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpeningPaymentModal, setIsOpeningPaymentModal] = useState<string | null>(null); // ID da request sendo carregada
  const openingModalRef = useRef<string | null>(null); // Ref para prevenir múltiplas chamadas (não causa re-render)
  const [searchTerm, setSearchTerm] = useState('');
  const [tabFilter, setTabFilter] = useState<AccountsPayableTabKey>('pending');
  const [dueStart, setDueStart] = useState<string>('');
  const [dueEnd, setDueEnd] = useState<string>('');
  const [createdStart, setCreatedStart] = useState<string>('');
  const [createdEnd, setCreatedEnd] = useState<string>('');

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

  const fetchRequests = useCallback(async () => {
    try {
      setIsLoading(true);
      
      // Buscar todos os dados para calcular totais
      const { data: allData } = await japFinanceApi.listRequests({
        status: ACCOUNTS_PAYABLE_STATUSES,
        limit: 100,
        search: searchTerm || undefined,
        dueStart: dueStart || undefined,
        dueEnd: dueEnd || undefined,
        createdStart: createdStart || undefined,
        createdEnd: createdEnd || undefined,
        excludePaymentMethod: 'CARD', // Excluir despesas de cartão (são faturas mensais, não entram no fluxo de pagamento)
      });
      
      // Filtrar para incluir solicitações com parcelas pendentes
      const filteredData = allData.filter((request) => {
        // Se tem parcelas, verificar se há parcelas pendentes
        if (request.installments && request.installments.length > 0) {
          const unpaidInstallments = request.installments.filter(i => !i.paidAt);
          if (unpaidInstallments.length > 0) {
            // Se o status é SCHEDULED ou AWAITING_SCHEDULING e há parcelas pendentes, sempre incluir
            // Isso garante que solicitações com pagamentos parciais continuem visíveis
            if (request.status === 'SCHEDULED' || request.status === 'AWAITING_SCHEDULING') {
              return true;
            }
            
            // Verificar se há schedules pendentes para essas parcelas
            const pendingSchedules = request.schedules?.filter(s => 
              (s.status === 'SCHEDULED' || s.status === 'PENDING') &&
              unpaidInstallments.some(inst => inst.id === (s as any).installmentId)
            ) || [];
            
            // Incluir se tem schedule pendente
            if (pendingSchedules.length > 0) {
              return true;
            }
            
            // Verificar se próxima parcela está próxima do vencimento (30 dias)
            const nextInstallment = unpaidInstallments
              .sort((a, b) => {
                const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
                const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
                return dateA - dateB;
              })[0];
            
            if (nextInstallment && nextInstallment.dueDate) {
              const daysUntilDue = Math.ceil(
                (new Date(nextInstallment.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
              );
              // Incluir se está dentro de 30 dias do vencimento
              return daysUntilDue <= 30;
            }
          }
        }
        
        // Comportamento padrão para solicitações sem parcelas
        return ACCOUNTS_PAYABLE_STATUSES.includes(request.status);
      });
      
      setAllRequests(filteredData);
      
      // Filtrar por aba selecionada
      if (tabFilter === 'pending') {
        setRequests(filteredData.filter((item) => 
          item.status === 'AWAITING_SCHEDULING' || item.status === 'SCHEDULED'
        ));
      } else {
        setRequests(filteredData.filter((item) => item.status === 'PAID'));
      }
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar contas a pagar.');
    } finally {
      setIsLoading(false);
    }
  }, [tabFilter, searchTerm, dueStart, dueEnd, createdStart, createdEnd]);

  // Calcular totais para as abas
  const tabCounts = useMemo(() => {
    const pending = allRequests.filter((item) => 
      item.status === 'AWAITING_SCHEDULING' || item.status === 'SCHEDULED'
    ).length;
    const completed = allRequests.filter((item) => item.status === 'PAID').length;
    return { pending, completed };
  }, [allRequests]);

  const accountsPayableTabsWithCounts: FilterTab[] = useMemo(() => [
    { id: 'pending', label: 'Pendente', variant: 'warning', count: tabCounts.pending },
    { id: 'completed', label: 'Concluído', variant: 'success', count: tabCounts.completed },
  ], [tabCounts]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  // Listener para atualizar quando pagamento é executado ou outras ações são realizadas
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'payment-executed' && e.newValue) {
        // Pagamento foi executado, recarregar dados
        fetchRequests();
        localStorage.removeItem('payment-executed');
      } else if (e.key === 'payment-request-updated' && e.newValue) {
        // Solicitação foi atualizada (status, cancelamento, etc), recarregar dados
        fetchRequests();
        localStorage.removeItem('payment-request-updated');
      }
    };

    const handlePaymentExecuted = () => {
      // Pagamento foi executado na mesma aba, recarregar dados
      fetchRequests();
      localStorage.removeItem('payment-executed');
    };

    const handleRequestUpdated = () => {
      // Solicitação foi atualizada na mesma aba, recarregar dados
      fetchRequests();
      localStorage.removeItem('payment-request-updated');
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('payment-executed', handlePaymentExecuted);
    window.addEventListener('payment-request-updated', handleRequestUpdated);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('payment-executed', handlePaymentExecuted);
      window.removeEventListener('payment-request-updated', handleRequestUpdated);
    };
  }, [fetchRequests]);

  const openMarkAsPaid = async (request: PaymentRequest) => {
    // Prevenir múltiplas chamadas simultâneas usando ref (não causa re-render)
    if (openingModalRef.current === request.id) {
      console.log('[AccountsPayablePage] openMarkAsPaid já em execução, ignorando chamada duplicada');
      return;
    }
    
    // Definir loading imediatamente antes de qualquer operação assíncrona
    // Usar flushSync para garantir que o estado seja atualizado de forma síncrona e force re-render
    openingModalRef.current = request.id;
    flushSync(() => {
      setIsOpeningPaymentModal(request.id);
    });
    
    try {
      // Buscar dados completos para garantir que temos todas as schedules e parcelas
      const full = await japFinanceApi.getRequest(request.id);
      if (!full) {
        toast.error('Não foi possível carregar a solicitação.');
        setIsOpeningPaymentModal(null);
        openingModalRef.current = null;
        return;
      }

      // Encontrar todas as schedules pendentes
      const pendingSchedules = full.schedules?.filter((s: PaymentSchedule) => 
        s.status === 'SCHEDULED' || s.status === 'PENDING'
      ) || [];

      if (pendingSchedules.length === 0) {
        toast.error('Nenhuma programação pendente encontrada para executar.');
        setIsOpeningPaymentModal(null);
        openingModalRef.current = null;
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
      
      // Limpar loading após abrir o modal com sucesso
      setIsOpeningPaymentModal(null);
      openingModalRef.current = null;
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível carregar a programação.');
      setIsOpeningPaymentModal(null);
      openingModalRef.current = null;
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
            ? new Date(payload.executedDate).toISOString()
            : undefined,
          attachmentIds: paymentAttachments.map((f) => f.id),
        });
      } else {
        // Se não tiver schedule, criar uma e executar
        // Primeiro criar a schedule
        const schedule = await japFinanceApi.schedulePayment(selectedRequestForPayment.id, {
          paymentMethod: selectedRequestForPayment.paymentMethod || 'PIX',
          scheduledDate: payload.executedDate
            ? new Date(payload.executedDate).toISOString()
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
            ? new Date(payload.executedDate).toISOString()
            : undefined,
          attachmentIds: paymentAttachments.map((f) => f.id),
        });
      }
      
      toast.success('Pagamento marcado como pago com sucesso.');
      
      // Disparar evento para atualizar dashboard em outras abas/páginas
      localStorage.setItem('payment-executed', Date.now().toString());
      // Disparar evento customizado para mesma aba
      window.dispatchEvent(new Event('payment-executed'));
      
      setSelectedRequestForPayment(null);
      setScheduleToExecute(null);
      setPaymentAttachments([]);
      resetPayment();
      fetchRequests();
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível marcar como pago.');
    }
  });

  const summary = useMemo(() => {
    const awaiting = requests.filter((item) => item.status === 'AWAITING_SCHEDULING').length;
    const scheduled = requests.filter((item) => item.status === 'SCHEDULED').length;
    const totalValue = requests.reduce((acc, curr) => acc + curr.grossAmount, 0);
    return { awaiting, scheduled, totalValue };
  }, [requests]);

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-japhub-black">Contas a Pagar</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <FilterTabs
            tabs={accountsPayableTabsWithCounts}
            activeTab={tabFilter}
            onChange={(id) => setTabFilter(id as AccountsPayableTabKey)}
            className="flex-1 min-w-[200px]"
          />
          <SearchBar
            placeholder="Buscar por tipo de despesa ou fornecedor..."
            value={searchTerm}
            onChange={setSearchTerm}
            className="flex-1 min-w-[200px]"
          />
        </div>
      </section>

      {/* Filtros de Data - Moderno e Compacto */}
      <section className="rounded-lg border border-neutral-200 bg-white p-4">
        <div className="space-y-3">
          <DateRangePicker
            dueDateRange={dueStart && dueEnd ? { startDate: dueStart, endDate: dueEnd } : undefined}
            createdDateRange={createdStart && createdEnd ? { startDate: createdStart, endDate: createdEnd } : undefined}
            onDueDateRangeChange={(range) => {
              if (range) {
                setDueStart(range.startDate);
                setDueEnd(range.endDate);
              } else {
                setDueStart('');
                setDueEnd('');
              }
            }}
            onCreatedDateRangeChange={(range) => {
              if (range) {
                setCreatedStart(range.startDate);
                setCreatedEnd(range.endDate);
              } else {
                setCreatedStart('');
                setCreatedEnd('');
              }
            }}
          />
          {/* Indicador de Filtros Ativos */}
          {(dueStart || dueEnd || createdStart || createdEnd) && (
            <div className="flex items-center gap-2 text-xs text-blue-600 bg-blue-50 px-3 py-2 rounded-lg border border-blue-200">
              <Filter className="h-3.5 w-3.5" />
              <span className="font-medium">Filtros de data ativos</span>
              <button
                onClick={() => {
                  setDueStart('');
                  setDueEnd('');
                  setCreatedStart('');
                  setCreatedEnd('');
                }}
                className="ml-auto text-blue-600 hover:text-blue-700 underline font-medium transition-colors"
                aria-label="Limpar todos os filtros de data"
              >
                Limpar todos
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Métricas - Redesenhadas com Hierarquia Visual */}
      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard
          title="Aguardando programação"
          value={`${summary.awaiting}`}
          caption="Solicitações prontas para definir forma de pagamento e data."
          icon={Clock4}
          variant="warning"
        />
        <MetricCard
          title="Pagamentos programados"
          value={`${summary.scheduled}`}
          caption="Pagamentos com data definida aguardando execução."
          icon={CreditCard}
          variant="info"
        />
        <MetricCard
          title="Valor total"
          value={formatCurrencyBRL(summary.totalValue)}
          caption="Somatório de todas as contas a pagar."
          icon={Receipt}
          variant="success"
        />
      </section>

      {/* Lista de solicitações */}
      {requests.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={isLoading ? 'Carregando contas a pagar...' : 'Nenhuma conta a pagar encontrada'}
          description={
            isLoading
              ? 'Buscando solicitações aguardando programação ou execução.'
              : 'Não há contas a pagar no momento.'
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((request) => {
            const isLoading = isOpeningPaymentModal === request.id;
            return (
              <PaymentRequestCard
                key={request.id}
                request={request}
                onSchedule={() => openMarkAsPaid(request)}
                onExecute={(schedule, req) => openMarkAsPaid(req || request)}
                onOpenDetails={() => setSelectedRequestForDetails(request)}
                onViewHistory={(req) => {
                  setSelectedRequestForHistory(req);
                }}
                hidePrimaryAction={false}
                isPrimaryActionLoading={isLoading}
              />
            );
          })}
        </div>
      )}

      {/* Modal para marcar como pago */}
      <OverlayModal
        isOpen={!!selectedRequestForPayment}
        onClose={() => {
          setSelectedRequestForPayment(null);
          setScheduleToExecute(null);
          setPaymentAttachments([]);
          setIsOpeningPaymentModal(null);
          openingModalRef.current = null;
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
                    Data programada: {new Date(scheduleToExecute.scheduledDate).toLocaleDateString('pt-BR')}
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
                                Vencimento original: {new Date(installment.dueDate).toLocaleDateString('pt-BR')}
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
              <Button type="submit" isLoading={isMarkingAsPaid}>
                Marcar como Pago
              </Button>
            </div>
          </form>
        )}
      </OverlayModal>

      {/* Modal de detalhes */}
      {selectedRequestForDetails && (
        <PaymentRequestDetailsModal
          request={selectedRequestForDetails}
          isOpen={!!selectedRequestForDetails}
          onClose={() => setSelectedRequestForDetails(null)}
        />
      )}

      {/* Modal de histórico */}
      {selectedRequestForHistory && (
        <PaymentRequestHistoryModal
          request={selectedRequestForHistory}
          isOpen={!!selectedRequestForHistory}
          onClose={() => setSelectedRequestForHistory(null)}
        />
      )}
    </div>
  );
};

