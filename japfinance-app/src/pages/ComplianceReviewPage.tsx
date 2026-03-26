import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { ShieldCheck, FileCheck2, AlertTriangle } from 'lucide-react';
import { japFinanceApi } from '../services/japFinanceApi';
import {
  ComplianceReviewPayload,
  PaymentComplianceStatus,
  PaymentRequest,
  PaymentRequestStatus,
} from '../services/types';
import { PaymentRequestCard } from '../components/requests/PaymentRequestCard';
import { OverlayModal } from '../components/ui/OverlayModal';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { MetricCard } from '../components/ui/MetricCard';
import { getComplianceStatusStyle } from '../utils/status';

const TARGET_STATUSES: PaymentRequestStatus[] = [
  'COMPLIANCE_PENDING',
  'COMPLIANCE_APPROVED',
  'COMPLIANCE_REJECTED',
  'AWAITING_SCHEDULING',
];

export const ComplianceReviewPage = () => {
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<PaymentRequest | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm<ComplianceReviewPayload>({
    defaultValues: {
      status: 'APPROVED',
      invoiceValid: true,
      cnpjValid: true,
      contractAttached: true,
      documentsComplete: true,
      policyCompliant: true,
      bankDataVerified: true,
    },
  });

  const selectedStatus = watch('status');

  const fetchRequests = useCallback(async () => {
    try {
      setIsLoading(true);
      const { data } = await japFinanceApi.listRequests({
        status: TARGET_STATUSES,
        limit: 20,
      });
      setRequests(data.filter((item) => item.status === 'COMPLIANCE_PENDING' || item.status === 'AWAITING_SCHEDULING'));
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar solicitações para revisão de compliance.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const openComplianceModal = (request: PaymentRequest) => {
    const lastReview = request.complianceReviews?.[0];
    setSelectedRequest(request);
    reset({
      status: lastReview?.status ?? 'APPROVED',
      notes: lastReview?.notes ?? '',
      invoiceValid: lastReview?.invoiceValid ?? true,
      cnpjValid: lastReview?.cnpjValid ?? true,
      contractAttached: lastReview?.contractAttached ?? true,
      documentsComplete: lastReview?.documentsComplete ?? true,
      policyCompliant: lastReview?.policyCompliant ?? true,
      bankDataVerified: lastReview?.bankDataVerified ?? true,
    });
  };

  const onSubmitCompliance = handleSubmit(async (payload) => {
    if (!selectedRequest) return;
    try {
      await japFinanceApi.recordCompliance(selectedRequest.id, payload);
      toast.success('Revisão de compliance registrada.');
      setSelectedRequest(null);
      fetchRequests();
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível registrar a revisão de compliance.');
    }
  });

  const summary = useMemo(() => {
    const total = requests.length;
    const pending = requests.filter((item) => item.status === 'COMPLIANCE_PENDING').length;
    const awaitingSchedule = requests.filter((item) => item.status === 'AWAITING_SCHEDULING').length;
    return { total, pending, awaitingSchedule };
  }, [requests]);

  return (
    <div className="space-y-6 md:space-y-8">
      <section className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-3">
        <MetricCard
          title="Revisões pendentes"
          value={`${summary.pending}`}
          caption="Solicitações aguardando checklist de compliance."
          icon={ShieldCheck}
          variant="info"
        />
        <MetricCard
          title="Aguardando programação"
          value={`${summary.awaitingSchedule}`}
          caption="Solicitações aprovadas em compliance aguardando etapa de pagamento."
          icon={FileCheck2}
          variant="success"
        />
        <MetricCard
          title="Checklist crítico"
          value={`${requests.filter((item) => item.complianceReviews[0]?.status === 'REJECTED').length}`}
          caption="Solicitações com não conformidades ou pendências severas."
          icon={AlertTriangle}
          variant="danger"
        />
      </section>

  {requests.length === 0 ? (
    <EmptyState
      icon={ShieldCheck}
      title={isLoading ? 'Carregando' : 'Nenhuma revisão pendente'}
      description={
        isLoading
          ? 'Buscando solicitações aguardando compliance.'
          : 'Todas as solicitações estão revisadas. Excelente governança!'
      }
    />
  ) : (
    <div className="grid gap-4 sm:gap-6">
      {requests.map((request) => (
        <PaymentRequestCard
          key={request.id}
          request={request}
          onCompliance={openComplianceModal}
          onOpenDetails={() => openComplianceModal(request)}
        />
      ))}
    </div>
  )}

      <OverlayModal
        isOpen={!!selectedRequest}
        onClose={() => setSelectedRequest(null)}
        title="Checklist de compliance"
        description="Realize a validação manual dos documentos e políticas antes de avançar para pagamento."
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelectedRequest(null)}>
              Cancelar
            </Button>
            <Button onClick={onSubmitCompliance} isLoading={isSubmitting}>
              Registrar compliance
            </Button>
          </>
        }
      >
        {selectedRequest && (
          <form className="space-y-4">
            <div className="rounded-xl border border-zinc-200 bg-japhub-gray-light p-4 text-sm">
              <p className="text-japhub-gray-medium">
                CNPJ: <span className="font-semibold text-japhub-text">{selectedRequest.supplierCnpj ?? 'Não informado'}</span>
              </p>
              <p className="text-japhub-gray-medium mt-1">
                Tipo de Despesa: <span className="font-semibold text-japhub-text">{selectedRequest.expenseType || selectedRequest.itemCategory || '—'}</span>
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm font-medium text-japhub-text">
                Resultado
                <select
                  className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  {...register('status')}
                >
                  <option value="APPROVED">Aprovado</option>
                  <option value="REJECTED">Reprovado</option>
                  <option value="PENDING">Pendente</option>
                </select>
              </label>
              <div className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium flex items-center">
                {getComplianceStatusStyle(selectedStatus as PaymentComplianceStatus).label}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {[
                { field: 'invoiceValid', label: 'Nota fiscal válida' },
                { field: 'cnpjValid', label: 'CNPJ ativo e regular' },
                { field: 'contractAttached', label: 'Contrato / pedido anexado' },
                { field: 'documentsComplete', label: 'Documentação completa' },
                { field: 'policyCompliant', label: 'Aderência às políticas internas' },
                { field: 'bankDataVerified', label: 'Dados bancários conferidos' },
              ].map((item) => (
                <label key={item.field} className="flex items-center gap-2 text-sm text-japhub-text">
                  <input type="checkbox" className="h-4 w-4 rounded border-zinc-300 text-japhub-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1" {...register(item.field as keyof ComplianceReviewPayload)} />
                  {item.label}
                </label>
              ))}
            </div>

            <label className="flex flex-col gap-1.5 text-sm font-medium text-japhub-text">
              Observações
              <textarea
                rows={4}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 resize-none"
                placeholder="Inclua orientações, pendências ou motivos da reprovação."
                {...register('notes')}
              />
            </label>
          </form>
        )}
      </OverlayModal>
    </div>
  );
};

