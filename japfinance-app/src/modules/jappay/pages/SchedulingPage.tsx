import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { CreditCard, Clock4, Receipt, Filter } from 'lucide-react';
import { japFinanceApi } from '../../../services/japFinanceApi';
import { useModulePermissions } from '../../../contexts/ModulePermissionContext';
import { FileUpload, UploadedFile } from '../../../components/ui/FileUpload';
import {
  PaymentMethod,
  PaymentRequest,
  PaymentRequestStatus,
  SchedulePaymentPayload,
} from '../../../services/types';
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
import { CurrencyInput } from '../../../components/ui/CurrencyInput';
import { InstallmentSchedule } from '../../../services/types';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';
import { PaymentRequestHistoryModal } from '../../../components/requests/PaymentRequestHistoryModal';

const SCHEDULING_STATUSES: PaymentRequestStatus[] = ['AWAITING_SCHEDULING', 'SCHEDULED', 'PAID'];

type SchedulingTabKey = 'pending' | 'completed';

const METHOD_LABELS: Record<PaymentMethod, string> = {
  PIX: 'PIX',
  BOLETO: 'Boleto',
  CARD: 'Cartão',
  TED: 'TED',
  TRANSFER: 'Transferência',
  TEF: 'TEF',
};

export const SchedulingPage = () => {
  const [allRequests, setAllRequests] = useState<PaymentRequest[]>([]);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<PaymentRequest | null>(null);
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [selectedRequestForHistory, setSelectedRequestForHistory] = useState<PaymentRequest | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingRequestDetails, setIsLoadingRequestDetails] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [tabFilter, setTabFilter] = useState<SchedulingTabKey>('pending');
  const [dueStart, setDueStart] = useState<string>('');
  const [dueEnd, setDueEnd] = useState<string>('');
  const [createdStart, setCreatedStart] = useState<string>('');
  const [createdEnd, setCreatedEnd] = useState<string>('');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm<SchedulePaymentPayload>({
    defaultValues: {
      paymentMethod: 'PIX',
      scheduledDate: new Date().toISOString().substring(0, 10),
    },
  });


  const method = watch('paymentMethod');

  const fetchRequests = useCallback(async () => {
    try {
      setIsLoading(true);
      
      // Buscar todos os dados para calcular totais
      const { data: allData } = await japFinanceApi.listRequests({
        status: SCHEDULING_STATUSES,
        limit: 100,
        search: searchTerm || undefined,
        dueStart: dueStart || undefined,
        dueEnd: dueEnd || undefined,
        createdStart: createdStart || undefined,
        createdEnd: createdEnd || undefined,
        excludePaymentMethod: 'CARD', // Excluir despesas de cartão (são faturas mensais, não entram no fluxo de pagamento)
      });
      
      // Filtrar para incluir solicitações com parcelas pendentes que têm schedules ou estão próximas do vencimento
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
        return SCHEDULING_STATUSES.includes(request.status);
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
      toast.error('Erro ao carregar solicitações para programação.');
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

  const schedulingTabsWithCounts: FilterTab[] = useMemo(() => [
    { id: 'pending', label: 'Pendente', variant: 'warning', count: tabCounts.pending },
    { id: 'completed', label: 'Concluído', variant: 'success', count: tabCounts.completed },
  ], [tabCounts]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const [installmentSchedules, setInstallmentSchedules] = useState<InstallmentSchedule[]>([]);

  // Funções auxiliares para trabalhar com datas no timezone local
  const formatLocalDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const createLocalDate = (dateString: string): Date => {
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day); // month é 0-indexed, cria no timezone local
  };

  // Converte uma data ISO (do backend) para string no formato YYYY-MM-DD no timezone local
  const isoToLocalDateString = (isoString: string | null | undefined): string => {
    if (!isoString) return formatLocalDate(new Date());
    // Se já está no formato YYYY-MM-DD, retorna direto
    if (/^\d{4}-\d{2}-\d{2}$/.test(isoString)) {
      return isoString;
    }
    // Se é uma data ISO completa, converte para local
    const date = new Date(isoString);
    return formatLocalDate(date);
  };

  // Converte uma data no formato YYYY-MM-DD para ISO string (para enviar ao backend)
  const localDateStringToISO = (dateString: string): string => {
    // Se já está no formato YYYY-MM-DD, cria uma data local e converte para ISO
    const localDate = createLocalDate(dateString);
    // Usa meio-dia (12:00:00) para evitar problemas de timezone
    // Isso garante que mesmo em timezones diferentes, a data não mude de dia
    const year = localDate.getFullYear();
    const month = String(localDate.getMonth() + 1).padStart(2, '0');
    const day = String(localDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}T12:00:00.000Z`;
  };

  const onOpenSchedule = async (request: PaymentRequest) => {
    try {
      // Buscar dados completos da solicitação para garantir que temos as parcelas
      const fullRequest = await japFinanceApi.getRequest(request.id);
      if (!fullRequest) {
        toast.error('Não foi possível carregar os dados da solicitação.');
        return;
      }
      
      setSelectedRequest(fullRequest);
      
      // Se tem parcelas, inicializar com dados das parcelas pendentes
      if (fullRequest.installments && fullRequest.installments.length > 0) {
        const unpaidInstallments = fullRequest.installments.filter(i => !i.paidAt);
        console.log('Parcelas encontradas:', fullRequest.installments.length, 'Pendentes:', unpaidInstallments.length);
        console.log('Detalhes das parcelas:', unpaidInstallments.map(inst => ({
          id: inst.id,
          installmentNumber: inst.installmentNumber,
          amount: inst.amount,
          dueDate: inst.dueDate
        })));
        
        if (unpaidInstallments.length > 0) {
          const schedules = unpaidInstallments.map(inst => {
            if (!inst.id) {
              console.error('⚠️ Parcela sem ID encontrada:', inst);
              return null;
            }
            return {
              installmentId: inst.id,
              scheduledDate: inst.dueDate ? isoToLocalDateString(inst.dueDate) : formatLocalDate(new Date()),
              amount: inst.amount
            };
          }).filter(Boolean) as InstallmentSchedule[];

          if (schedules.length !== unpaidInstallments.length) {
            toast.error('Algumas parcelas não têm ID válido. Por favor, recarregue a página.');
            return;
          }

          console.log('Parcelas preparadas para agendamento:', schedules);
          setInstallmentSchedules(schedules);
        } else {
          console.log('Todas as parcelas já foram pagas');
          setInstallmentSchedules([]);
        }
      } else {
        console.log('Nenhuma parcela encontrada na solicitação');
        setInstallmentSchedules([]);
      }
      
      reset({
        paymentMethod: fullRequest.paymentMethod || 'PIX',
        scheduledDate: new Date().toISOString().substring(0, 10),
        notes: '',
        // Preencher com dados bancários da solicitação
        bankName: fullRequest.bankName || '',
        account: fullRequest.account || '',
        agency: fullRequest.agency || '',
        pixKey: fullRequest.pixKey || '',
        // Nota: beneficiaryName e cardLastDigits não são usados na programação,
        // apenas na criação da solicitação
      });
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar dados da solicitação.');
    }
  };


  const onSchedulePayment = handleSubmit(async (payload) => {
    if (!selectedRequest) return;
    try {
      // Se tem parcelas, enviar array de installments
      if (selectedRequest.installments && selectedRequest.installments.length > 0 && installmentSchedules.length > 0) {
        // Validar se todos os installmentIds estão preenchidos
        const invalidInstallments = installmentSchedules.filter(inst => !inst.installmentId || inst.installmentId === '');
        if (invalidInstallments.length > 0) {
          console.error('Parcelas sem ID válido:', invalidInstallments);
          toast.error('Erro: Algumas parcelas não têm ID válido. Por favor, recarregue a página e tente novamente.');
          return;
        }

        // Validar se todas as datas estão preenchidas
        const invalidDates = installmentSchedules.filter(inst => !inst.scheduledDate);
        if (invalidDates.length > 0) {
          toast.error('Erro: Todas as parcelas devem ter uma data programada.');
          return;
        }

        const installmentsPayload = installmentSchedules.map(inst => {
          const scheduledDateISO = localDateStringToISO(inst.scheduledDate);
          console.log('Convertendo data:', {
            original: inst.scheduledDate,
            iso: scheduledDateISO,
            installmentId: inst.installmentId
          });
          return {
            installmentId: inst.installmentId,
            scheduledDate: scheduledDateISO,
            amount: inst.amount
          };
        });

        const fullPayload = {
          ...payload,
          installments: installmentsPayload,
        };

        console.log('Enviando payload para agendamento:', JSON.stringify(fullPayload, null, 2));

        await japFinanceApi.schedulePayment(selectedRequest.id, fullPayload);
      } else {
        // Pagamento único (sem parcelas)
        const singlePayload = {
          ...payload,
          scheduledDate: payload.scheduledDate ? localDateStringToISO(payload.scheduledDate) : undefined,
        };
        console.log('Enviando payload para pagamento único:', JSON.stringify(singlePayload, null, 2));
        await japFinanceApi.schedulePayment(selectedRequest.id, singlePayload);
      }
      
      // Disparar evento para atualizar outras páginas
      localStorage.setItem('payment-request-updated', Date.now().toString());
      window.dispatchEvent(new Event('payment-request-updated'));
      
      toast.success('Pagamento programado com sucesso.');
      setSelectedRequest(null);
      setInstallmentSchedules([]);
      fetchRequests();
    } catch (error: any) {
      console.error('Erro completo ao programar pagamento:', error);
      console.error('Response data:', error.response?.data);
      
      // Melhorar tratamento de erros para mostrar detalhes da validação
      if (error.response?.data?.errors) {
        const errorMessages = error.response.data.errors.map((e: any) => {
          const path = e.path ? `${e.path}: ` : '';
          return `${path}${e.message}`;
        }).join('\n');
        console.error('Erros de validação:', errorMessages);
        toast.error(`Erro de validação:\n${errorMessages}`, { duration: 5000 });
      } else if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error('Não foi possível programar o pagamento.');
      }
    }
  });


  const summary = useMemo(() => {
    const awaiting = requests.filter((item) => item.status === 'AWAITING_SCHEDULING').length;
    const scheduled = requests.filter((item) => item.status === 'SCHEDULED').length;
    const paid = requests.filter((item) => item.status === 'PAID').length;
    const totalScheduledValue = requests
      .filter((item) => item.status !== 'AWAITING_SCHEDULING')
      .reduce((acc, curr) => acc + curr.grossAmount, 0);
    return { awaiting, scheduled, paid, totalScheduledValue };
  }, [requests]);

  return (
    <div className="space-y-6">
      {/* Abas de filtro */}
      <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-japhub-black">Programação de Pagamentos</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <FilterTabs
            tabs={schedulingTabsWithCounts}
            activeTab={tabFilter}
            onChange={(id) => setTabFilter(id as SchedulingTabKey)}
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
          title="Valor programado"
          value={formatCurrencyBRL(summary.totalScheduledValue)}
          caption="Somatório de pagamentos já em fila."
          icon={Receipt}
          variant="success"
        />
      </section>

      {requests.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={isLoading ? 'Carregando solicitações...' : 'Nenhum pagamento pendente'}
          description={
            isLoading
              ? 'Buscando solicitações aguardando programação ou execução.'
              : 'Todos os pagamentos foram executados ou não há solicitações aprovadas.'
          }
        />
      ) : (
        <div className="space-y-4">
      {requests.map((request) => (
        <PaymentRequestCard
          key={request.id}
          request={request}
          onSchedule={() => onOpenSchedule(request)}
          onOpenDetails={() => setSelectedRequestForDetails(request)}
          onViewHistory={() => setSelectedRequestForHistory(request)}
        />
      ))}
        </div>
      )}

      <OverlayModal
        isOpen={!!selectedRequest}
        onClose={() => {
          setSelectedRequest(null);
          setInstallmentSchedules([]);
        }}
        title="Programar pagamento"
        description="Defina a forma de pagamento, dados bancários e data de execução."
        footer={
          <>
            <Button variant="ghost" onClick={() => {
              setSelectedRequest(null);
              setInstallmentSchedules([]);
            }}>
              Cancelar
            </Button>
            <Button onClick={onSchedulePayment} isLoading={isSubmitting || isLoadingRequestDetails}>
              Programar
            </Button>
          </>
        }
        size="lg"
      >
        {isLoadingRequestDetails ? (
          <div className="flex items-center justify-center py-8">
            <p className="text-sm text-gray-500">Carregando dados da solicitação...</p>
          </div>
        ) : selectedRequest && (
          <form className="space-y-4 text-sm">
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
              <p className="text-japhub-gray-medium">
                Valor solicitado:{' '}
                <span className="font-semibold text-japhub-black">{formatCurrencyBRL(selectedRequest.grossAmount)}</span>
              </p>
              <p className="text-japhub-gray-medium">
                Solicitante: <span className="font-semibold text-japhub-black">{selectedRequest.requester?.name ?? '—'}</span>
              </p>
            </div>

            <label className="flex flex-col gap-1 text-sm">
              Forma de pagamento
              <select
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                {...register('paymentMethod')}
              >
                {Object.entries(METHOD_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                Instituição / Banco
                <input
                  type="text"
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                  {...register('bankName')}
                />
              </label>
              {(!selectedRequest.installments || selectedRequest.installments.length === 0) && (
                <label className="flex flex-col gap-1 text-sm">
                  Data programada
                  <input
                    type="date"
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                    {...register('scheduledDate', { required: !selectedRequest.installments || selectedRequest.installments.length === 0 })}
                  />
                </label>
              )}
            </div>

            {/* Tabela de parcelas se houver */}
            {selectedRequest.installments && selectedRequest.installments.length > 0 && installmentSchedules.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-gray-900">Parcelas a programar</h4>
                <div className="overflow-x-auto border border-gray-200 rounded-lg">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Parcela</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Valor</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Vencimento Original</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Data de Pagamento</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {installmentSchedules.map((instSchedule, index) => {
                        const installment = selectedRequest.installments?.find(i => i.id === instSchedule.installmentId);
                        if (!installment) return null;
                        
                        return (
                          <tr key={instSchedule.installmentId} className="hover:bg-gray-50">
                            <td className="px-4 py-2 text-sm text-gray-900">
                              {installment.isDownPayment ? 'Entrada' : `${installment.installmentNumber}ª`}
                            </td>
                            <td className="px-4 py-2 text-sm">
                              <CurrencyInput
                                value={instSchedule.amount || installment.amount}
                                onChange={(value) => {
                                  const updated = [...installmentSchedules];
                                  updated[index].amount = value || installment.amount;
                                  setInstallmentSchedules(updated);
                                }}
                                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                                min={0}
                              />
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-500">
                              {installment.dueDate ? (() => {
                                const dateStr = isoToLocalDateString(installment.dueDate);
                                const date = createLocalDate(dateStr);
                                return date.toLocaleDateString('pt-BR');
                              })() : '—'}
                            </td>
                            <td className="px-4 py-2 text-sm">
                              <input
                                type="date"
                                value={instSchedule.scheduledDate}
                                onChange={(e) => {
                                  const updated = [...installmentSchedules];
                                  updated[index].scheduledDate = e.target.value;
                                  setInstallmentSchedules(updated);
                                }}
                                min={new Date().toISOString().substring(0, 10)}
                                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                                required
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {(method === 'TED' || method === 'TRANSFER' || method === 'TEF') && (
              <div className="grid gap-3 md:grid-cols-3">
                <label className="flex flex-col gap-1 text-sm">
                  Agência
                  <input
                    type="text"
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                    {...register('agency')}
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Conta
                  <input
                    type="text"
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                    {...register('account')}
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Observações
                  <input
                    type="text"
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                    {...register('notes')}
                  />
                </label>
              </div>
            )}

            {method === 'PIX' && (
              <label className="flex flex-col gap-1 text-sm">
                Chave PIX
                <input
                  type="text"
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                  {...register('pixKey')}
                />
              </label>
            )}
          </form>
        )}
      </OverlayModal>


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
    </div>
  );
};


