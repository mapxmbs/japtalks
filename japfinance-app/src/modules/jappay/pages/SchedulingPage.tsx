import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { CreditCard, Clock4, Receipt } from 'lucide-react';
import { japFinanceApi } from '../../../services/japFinanceApi';
import { useModulePermissions } from '../../../contexts/ModulePermissionContext';
import { FileUpload, UploadedFile } from '../../../components/ui/FileUpload';
import {
  ExecutePaymentPayload,
  PaymentMethod,
  PaymentRequest,
  PaymentRequestStatus,
  PaymentSchedule,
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
import { formatCurrencyBRL } from '../../../utils/transformers';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';

const SCHEDULING_STATUSES: PaymentRequestStatus[] = ['AWAITING_SCHEDULING', 'SCHEDULED', 'PAID'];

type SchedulingStatusFilterKey = 'all' | 'awaiting' | 'scheduled' | 'paid';

const SCHEDULING_STATUS_FILTERS: Record<
  SchedulingStatusFilterKey,
  { label: string; statuses?: PaymentRequestStatus[] }
> = {
  all: { label: 'Todas' },
  awaiting: {
    label: 'Aguardando programação',
    statuses: ['AWAITING_SCHEDULING'],
  },
  scheduled: {
    label: 'Programadas',
    statuses: ['SCHEDULED'],
  },
  paid: {
    label: 'Pagas',
    statuses: ['PAID'],
  },
};

const SCHEDULING_STATUS_TABS: FilterTab[] = [
  { id: 'all', label: 'Todas' },
  { id: 'awaiting', label: 'Aguardando programação', variant: 'warning' },
  { id: 'scheduled', label: 'Programadas', variant: 'info' },
  { id: 'paid', label: 'Pagas', variant: 'success' },
];

const METHOD_LABELS: Record<PaymentMethod, string> = {
  PIX: 'PIX',
  BOLETO: 'Boleto',
  CARD: 'Cartão',
  TED: 'TED',
  TRANSFER: 'Transferência',
  TEF: 'TEF',
};

export const SchedulingPage = () => {
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<PaymentRequest | null>(null);
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [scheduleToExecute, setScheduleToExecute] = useState<PaymentSchedule | null>(null);
  const [requestForExecution, setRequestForExecution] = useState<PaymentRequest | null>(null);
  const [executionAttachments, setExecutionAttachments] = useState<UploadedFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<SchedulingStatusFilterKey>('all');
  const [dueStart, setDueStart] = useState<string>('');
  const [dueEnd, setDueEnd] = useState<string>('');
  const [createdStart, setCreatedStart] = useState<string>('');
  const [createdEnd, setCreatedEnd] = useState<string>('');
  const [costCenterFilter, setCostCenterFilter] = useState<string>('');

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
      const statusList =
        statusFilter === 'all' ? SCHEDULING_STATUSES : SCHEDULING_STATUS_FILTERS[statusFilter].statuses;

      const { data } = await japFinanceApi.listRequests({
        status: statusList,
        limit: 30,
        search: searchTerm || undefined,
        dueStart: dueStart || undefined,
        dueEnd: dueEnd || undefined,
        createdStart: createdStart || undefined,
        createdEnd: createdEnd || undefined,
        costCenter: costCenterFilter || undefined,
      });
      setRequests(data);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar solicitações para programação.');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, searchTerm, dueStart, dueEnd, createdStart, createdEnd, costCenterFilter]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const onOpenSchedule = (request: PaymentRequest) => {
    setSelectedRequest(request);
    reset({
      paymentMethod: request.paymentMethod || 'PIX',
      scheduledDate: new Date().toISOString().substring(0, 10),
      notes: '',
      // Preencher com dados bancários da solicitação
      bankName: request.bankName || '',
      account: request.account || '',
      agency: request.agency || '',
      pixKey: request.pixKey || '',
      // Nota: beneficiaryName e cardLastDigits não são usados na programação,
      // apenas na criação da solicitação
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

  // Garantir que, ao registrar pagamento, tenhamos uma schedule carregada; se não vier na listagem, buscar antes.
  const openExecutionWithFetch = async (request: PaymentRequest) => {
    // Tenta usar uma schedule já presente
    const scheduleFromList =
      request.schedules?.find((s) => s.status === 'SCHEDULED') ??
      (request.schedules && request.schedules.length > 0 ? request.schedules[0] : undefined);

    if (scheduleFromList) {
      onOpenExecution(scheduleFromList, request);
      return;
    }

    // Se não veio na listagem, buscar detalhes completos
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
        scheduledDate: new Date(payload.scheduledDate).toISOString(),
      });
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
        attachmentIds: executionAttachments.map((f) => f.id),
      });
      toast.success('Pagamento executado.');
      setScheduleToExecute(null);
      setRequestForExecution(null);
      setExecutionAttachments([]);
      resetExecution();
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
      {/* Barra de filtros (similar ao submódulo Solicitações) */}
      <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex-1">
          <SearchBar
            placeholder="Buscar por tipo de despesa, fornecedor ou centro de custo..."
            value={searchTerm}
            onChange={setSearchTerm}
          />
        </div>
        <div className="w-full md:w-auto">
          <FilterTabs
            tabs={SCHEDULING_STATUS_TABS}
            activeTab={statusFilter}
            onChange={(id) => setStatusFilter(id as SchedulingStatusFilterKey)}
          />
        </div>
      </section>

      {/* Filtros adicionais (datas e centro de custo) */}
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1 text-sm">
          Data de vencimento inicial
          <input
            type="date"
            value={dueStart}
            onChange={(e) => setDueStart(e.target.value)}
            className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Data de vencimento final
          <input
            type="date"
            value={dueEnd}
            onChange={(e) => setDueEnd(e.target.value)}
            min={dueStart || undefined}
            className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Data de criação inicial
          <input
            type="date"
            value={createdStart}
            onChange={(e) => setCreatedStart(e.target.value)}
            className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Data de criação final
          <input
            type="date"
            value={createdEnd}
            onChange={(e) => setCreatedEnd(e.target.value)}
            min={createdStart || undefined}
            className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Centro de custo
          <input
            type="text"
            value={costCenterFilter}
            onChange={(e) => setCostCenterFilter(e.target.value)}
            placeholder="Código do centro de custo"
            className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
          />
        </label>
      </section>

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
          onOpenDetails={() => setSelectedRequestForDetails(request)}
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
              <label className="flex flex-col gap-1 text-sm">
                Data programada
                <input
                  type="date"
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                  {...register('scheduledDate', { required: true })}
                />
              </label>
            </div>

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
                <span className="font-semibold text-japhub-black">
                  {METHOD_LABELS[scheduleToExecute.paymentMethod]}
                </span>
              </p>
              {requestForExecution && (
                <p className="text-japhub-gray-medium">
                  Solicitação:{' '}
                  <span className="font-semibold text-japhub-black">
                    {formatCurrencyBRL(requestForExecution.grossAmount)} • {requestForExecution.expenseType || requestForExecution.itemCategory || 'Solicitação'}
                  </span>
                </p>
              )}
              <div className="mt-2">
                <StatusBadge kind="schedule" value={scheduleToExecute.status} />
              </div>
            </div>

            <label className="flex flex-col gap-1 text-sm">
              Data de execução
              <input
                type="date"
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                {...registerExecution('executedDate')}
              />
            </label>

            <label className="flex flex-col gap-1 text-sm">
              Resultado
              <select
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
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
                className="rounded-2xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                placeholder="Informe dados do comprovante, protocolo bancário ou motivo do cancelamento."
                {...registerExecution('notes')}
              />
            </label>

            <FileUpload
              onFilesUploaded={(files) => setExecutionAttachments(files)}
              maxFiles={5}
              maxSizeMB={10}
              label="Anexar comprovantes de pagamento"
            />
          </form>
        )}
      </OverlayModal>

      <PaymentRequestDetailsModal
        request={selectedRequestForDetails}
        isOpen={!!selectedRequestForDetails}
        onClose={() => setSelectedRequestForDetails(null)}
      />
    </div>
  );
};


