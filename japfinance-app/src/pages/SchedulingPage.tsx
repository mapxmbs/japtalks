import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { CreditCard, Clock4, Receipt } from 'lucide-react';
import { japFinanceApi } from '../services/japFinanceApi';
import {
  ExecutePaymentPayload,
  PaymentMethod,
  PaymentRequest,
  PaymentRequestStatus,
  PaymentSchedule,
  SchedulePaymentPayload,
} from '../services/types';
import { PaymentRequestCard } from '../components/requests/PaymentRequestCard';
import { OverlayModal } from '../components/ui/OverlayModal';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { MetricCard } from '../components/ui/MetricCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { formatCurrencyBRL } from '../utils/transformers';

const SCHEDULING_STATUSES: PaymentRequestStatus[] = [
  'AWAITING_SCHEDULING',
  'SCHEDULED',
  'PAID',
];

const METHOD_LABELS: Record<PaymentMethod, string> = {
  PIX: 'PIX',
  BOLETO: 'BOLETO',
  CARD: 'CARTÃO',
  TED: 'TED',
  TRANSFER: 'TRANSFERÊNCIA',
  TEF: 'TEF',
  ENCONTRO_DE_CONTAS: 'ENCONTRO DE CONTAS',
  ARQUIVO_BANCARIO: 'ARQUIVO BANCÁRIO',
  DINHEIRO: 'DINHEIRO',
  DINHEIRO_LOGISTICA: 'DINHEIRO LOGÍSTICA',
  DEBITO_AUTOMATICO: 'DÉBITO AUTOMÁTICO',
};

export const SchedulingPage = () => {
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<PaymentRequest | null>(null);
  const [scheduleToExecute, setScheduleToExecute] = useState<PaymentSchedule | null>(null);
  const [requestForExecution, setRequestForExecution] = useState<PaymentRequest | null>(null);
  const [isLoading, setIsLoading] = useState(false);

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

  const {
    register: registerExecution,
    handleSubmit: handleSubmitExecution,
    reset: resetExecution,
    formState: { isSubmitting: isExecuting },
  } = useForm<ExecutePaymentPayload>({
    defaultValues: {
      executedDate: new Date().toISOString().substring(0, 10),
      status: 'PAID',
    },
  });

  const method = watch('paymentMethod');

  const fetchRequests = useCallback(async () => {
    try {
      setIsLoading(true);
      const { data } = await japFinanceApi.listRequests({
        status: SCHEDULING_STATUSES,
        limit: 30,
      });
      setRequests(data);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar solicitações para programação.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const onOpenSchedule = (request: PaymentRequest) => {
    setSelectedRequest(request);
    reset({
      paymentMethod: 'PIX',
      scheduledDate: new Date().toISOString().substring(0, 10),
      notes: '',
      bankName: '',
      account: '',
      agency: '',
      pixKey: '',
    });
  };

  const onOpenExecution = (schedule: PaymentSchedule, request: PaymentRequest) => {
    setScheduleToExecute(schedule);
    setRequestForExecution(request);
    resetExecution({
      executedDate: new Date().toISOString().substring(0, 10),
      status: 'PAID',
      notes: '',
    });
  };

  // Garantir que haja schedule antes de abrir o modal de execução; se não vier na listagem, buscar.
  const openExecutionWithFetch = async (request: PaymentRequest) => {
    const scheduleFromList =
      request.schedules?.find((s) => s.status === 'SCHEDULED') ??
      (request.schedules && request.schedules.length > 0 ? request.schedules[0] : undefined);

    if (scheduleFromList) {
      onOpenExecution(scheduleFromList, request);
      return;
    }

    try {
      const full = await japFinanceApi.getRequest(request.id);
      if (!full) {
        toast.error('Não foi possível carregar a solicitação.');
        return;
      }
      const schedule =
        full.schedules?.find((s: PaymentSchedule) => s.status === 'SCHEDULED') ??
        (full.schedules && full.schedules.length > 0 ? full.schedules[0] : undefined);

      if (schedule) {
        onOpenExecution(schedule, full);
      } else {
        toast.error('Nenhuma programação encontrada para executar.');
      }
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível carregar a programação para executar.');
    }
  };

  const onSchedulePayment = handleSubmit(async (payload) => {
    if (!selectedRequest) return;
    try {
      await japFinanceApi.schedulePayment(selectedRequest.id, {
        ...payload,
        scheduledDate: payload.scheduledDate ? new Date(payload.scheduledDate).toISOString() : undefined,
      });
      
      // Disparar evento para atualizar outras páginas
      localStorage.setItem('payment-request-updated', Date.now().toString());
      window.dispatchEvent(new Event('payment-request-updated'));
      
      toast.success('Pagamento programado com sucesso.');
      setSelectedRequest(null);
      fetchRequests();
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível programar o pagamento.');
    }
  });

  const onExecutePayment = handleSubmitExecution(async (payload) => {
    if (!scheduleToExecute) return;
    try {
      await japFinanceApi.executePayment(scheduleToExecute.id, {
        ...payload,
        executedDate: payload.executedDate
          ? new Date(payload.executedDate).toISOString()
          : undefined,
      });
      
      // Disparar evento para atualizar dashboard em outras abas/páginas
      localStorage.setItem('payment-executed', Date.now().toString());
      // Disparar evento customizado para mesma aba
      window.dispatchEvent(new Event('payment-executed'));
      
      toast.success('Pagamento executado.');
      setScheduleToExecute(null);
      fetchRequests();
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível registrar a execução.');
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
    <div className="space-y-8">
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
          title="Valor programado"
          value={formatCurrencyBRL(summary.totalScheduledValue)}
          caption="Somatório de pagamentos já em fila."
          icon={<Receipt className="h-8 w-8" />}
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
        <div className="grid gap-6">
      {requests.map((request) => (
        <PaymentRequestCard
          key={request.id}
          request={request}
          onSchedule={() => onOpenSchedule(request)}
          onExecute={() => openExecutionWithFetch(request)}
          onOpenDetails={() => setSelectedRequest(request)}
        />
      ))}
        </div>
      )}

      <OverlayModal
        isOpen={!!selectedRequest}
        onClose={() => setSelectedRequest(null)}
        title="Programar pagamento"
        description="Defina a forma de pagamento, dados bancários e data de execução."
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelectedRequest(null)}>
              Cancelar
            </Button>
            <Button onClick={onSchedulePayment} isLoading={isSubmitting}>
              Programar
            </Button>
          </>
        }
        size="lg"
      >
        {selectedRequest && (
          <form className="space-y-4 text-sm">
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
              <p className="text-japhub-gray-medium">
                Valor solicitado:{' '}
                <span className="font-semibold text-japhub-text">{formatCurrencyBRL(selectedRequest.grossAmount)}</span>
              </p>
              <p className="text-japhub-gray-medium">
                Solicitante: <span className="font-semibold text-japhub-text">{selectedRequest.requester?.name ?? '—'}</span>
              </p>
            </div>

            <label className="flex flex-col gap-1 text-sm">
              Forma de pagamento
              <select
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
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
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  {...register('bankName')}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Data programada
                <input
                  type="date"
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  {...register('scheduledDate', { required: true })}
                />
              </label>
            </div>

            {method === 'TRANSFER' && (
              <div className="grid gap-3 md:grid-cols-3">
                <label className="flex flex-col gap-1 text-sm">
                  Agência
                  <input
                    type="text"
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                    {...register('agency')}
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Conta
                  <input
                    type="text"
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                    {...register('account')}
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Observações
                  <input
                    type="text"
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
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
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  {...register('pixKey')}
                />
              </label>
            )}
          </form>
        )}
      </OverlayModal>

      <OverlayModal
        isOpen={!!scheduleToExecute}
        onClose={() => {
          setScheduleToExecute(null);
          setRequestForExecution(null);
        }}
        title="Registrar execução"
        description="Confirme que o pagamento foi executado e anexe comprovantes se necessário."
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setScheduleToExecute(null);
                setRequestForExecution(null);
              }}
            >
              Cancelar
            </Button>
            <Button onClick={onExecutePayment} isLoading={isExecuting}>
              Registrar pagamento
            </Button>
          </>
        }
      >
        {scheduleToExecute && (
          <form className="space-y-4 text-sm">
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
              <p className="text-japhub-gray-medium">
                Forma de pagamento:{' '}
                <span className="font-semibold text-japhub-text">
                  {METHOD_LABELS[scheduleToExecute.paymentMethod]}
                </span>
              </p>
              {requestForExecution && (
                <p className="text-japhub-gray-medium">
                  Solicitação:{' '}
                  <span className="font-semibold text-japhub-text">
                    {formatCurrencyBRL(requestForExecution.grossAmount)} • {requestForExecution.expenseType || requestForExecution.itemCategory || 'Solicitação'}
                  </span>
                </p>
              )}
              <div className="mt-2">
                <StatusBadge kind="schedule" value={scheduleToExecute.status} />
              </div>
            </div>

            {(() => {
              const installment = requestForExecution?.installments?.find(
                (i) => i.id === scheduleToExecute.installmentId
              );
              if (!installment) return null;
              return (
                <label className="flex flex-col gap-1 text-sm">
                  Valor a pagar ({installment.isDownPayment ? 'Entrada' : `${installment.installmentNumber}ª Parcela`})
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    defaultValue={Number(installment.amount)}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                    {...registerExecution('paidAmount', { valueAsNumber: true })}
                  />
                  <span className="text-xs text-neutral-400">
                    Valor original: {formatCurrencyBRL(installment.amount)}
                  </span>
                </label>
              );
            })()}

            <label className="flex flex-col gap-1 text-sm">
              Data de execução
              <input
                type="date"
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                {...registerExecution('executedDate')}
              />
            </label>

            <label className="flex flex-col gap-1 text-sm">
              Resultado
              <select
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                {...registerExecution('status')}
              >
                <option value="PAID">Pago</option>
                <option value="CANCELED">Cancelado</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 text-sm">
              Observações
              <textarea
                rows={4}
                className="rounded-2xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                placeholder="Informe dados do comprovante, protocolo bancário ou motivo do cancelamento."
                {...registerExecution('notes')}
              />
            </label>
          </form>
        )}
      </OverlayModal>
    </div>
  );
};

