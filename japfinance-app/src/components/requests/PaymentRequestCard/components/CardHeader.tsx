import { memo, useMemo } from 'react';
import { PaymentRequest } from '../../../../services/types';
import { StatusBadge } from '../../../ui/StatusBadge';
import { AlertCircle, Calendar, Clock, CreditCard, FileCheck } from 'lucide-react';
import { useInstallmentInfo } from '../../hooks/useInstallmentInfo';
import { usePaymentRequestUrgency } from '../../hooks/usePaymentRequestUrgency';
import { formatDateLocal } from '../../../../utils/transformers';
import { getDisplayStatus } from '../../../../utils/status';

interface CardHeaderProps {
  request: PaymentRequest;
}

export const CardHeader = memo(({ request }: CardHeaderProps) => {
  const installmentInfo = useInstallmentInfo(request);
  const urgency = usePaymentRequestUrgency(request);

  // Status de exibição: mostra "PAGO", "PARCIALMENTE PAGO" ou "PAGAMENTO PROGRAMADO"
  // conforme o estado real de pagamento (parcelas pagas, schedules executados, etc.)
  const displayStatus = useMemo(
    () => getDisplayStatus(request),
    [request.status, request.schedules, request.isAlreadyPaid, request.installments]
  );

  const nextInstallment = installmentInfo?.nextInstallment;
  const isInstallmentDate = !!nextInstallment;
  
  // Determinar data de vencimento para exibição
  const dueDateString = isInstallmentDate && nextInstallment?.dueDate
    ? nextInstallment.dueDate
    : request.dueDate
    ? request.dueDate
    : null;

  // Formatar data para exibição
  const formattedDate = dueDateString 
    ? formatDateLocal(dueDateString)
    : null;

  // Verificar se há data programada diferente da data limite
  const scheduledSchedule = request.schedules?.find(s => 
    s.status === 'SCHEDULED' || s.status === 'PENDING'
  );
  
  const scheduledDateString = scheduledSchedule?.scheduledDate || null;

  // Comparar datas (apenas o dia, ignorando hora)
  const isScheduledDateDifferent = scheduledDateString && dueDateString && (() => {
    if (!scheduledDateString || !dueDateString) return false;
    
    // Extrair apenas a parte da data (YYYY-MM-DD)
    const scheduledDateOnly = scheduledDateString.split('T')[0];
    const dueDateOnly = dueDateString.split('T')[0];
    
    return scheduledDateOnly !== dueDateOnly;
  })();

  const formattedScheduledDate = scheduledDateString
    ? formatDateLocal(scheduledDateString)
    : null;

  return (
    <header className="flex items-center gap-2 flex-wrap">
      <StatusBadge value={displayStatus} />
      {urgency && (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${urgency.className}`}>
          <Clock className="h-3 w-3" aria-hidden="true" />
          {urgency.label}
        </span>
      )}
      {/* Badge especial para entrada */}
      {nextInstallment && nextInstallment.isDownPayment && formattedDate && (
        <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium bg-info-100 text-info-700">
          <Calendar className="h-3 w-3" aria-hidden="true" />
          Entrada {request.paymentMethod === 'PIX' ? 'prazo' : 'vence'} em {formattedDate}
        </span>
      )}
      {/* Data de vencimento - Compacta (apenas se não for entrada) */}
      {dueDateString && (!nextInstallment || !nextInstallment.isDownPayment) && (
        <div className="flex items-center gap-1 text-xs text-neutral-500">
          <Calendar className="h-3 w-3" />
          <span>
            {request.paymentMethod === 'PIX' ? 'Prazo' : 'Vence'} em {formatDateLocal(dueDateString).split('/').slice(0, 2).join('/')}
          </span>
        </div>
      )}
      {/* Badge de data programada quando diferente da data limite */}
      {isScheduledDateDifferent && formattedScheduledDate && (
        <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium bg-info-100 text-info-700 border border-info-200">
          <Calendar className="h-3 w-3" aria-hidden="true" />
          Programado para {formattedScheduledDate}
        </span>
      )}
      {/* Badge Não previsto */}
      {request.isUnplannedExpense && (
        <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium bg-warning-100 text-warning-700 border border-warning-200">
          <AlertCircle className="h-3 w-3" aria-hidden="true" />
          Não previsto
        </span>
      )}
      {/* Badge NF Lançada */}
      {request.invoiceLaunched && (
        <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium bg-success-100 text-success-700 border border-success-200">
          <FileCheck className="h-3 w-3" aria-hidden="true" />
          NF Lançada
        </span>
      )}
    </header>
  );
}, (prevProps, nextProps) => {
  // Comparar schedules para detectar mudanças na data programada
  const prevSchedule = prevProps.request.schedules?.find(s => 
    s.status === 'SCHEDULED' || s.status === 'PENDING'
  );
  const nextSchedule = nextProps.request.schedules?.find(s => 
    s.status === 'SCHEDULED' || s.status === 'PENDING'
  );
  const scheduleChanged = prevSchedule?.scheduledDate !== nextSchedule?.scheduledDate;

  // Comparar se houve mudança no status de pagamento das schedules (afeta a badge exibida)
  const prevHasPaid = prevProps.request.schedules?.some(s => s.status === 'PAID') ?? false;
  const nextHasPaid = nextProps.request.schedules?.some(s => s.status === 'PAID') ?? false;
  const paidStatusChanged = prevHasPaid !== nextHasPaid;

  // Comparar se houve mudança nas parcelas pagas (afeta badge PARTIALLY_PAID vs PAID)
  const prevPaidInstallments = prevProps.request.installments?.filter(i => i.paidAt !== null).length ?? 0;
  const nextPaidInstallments = nextProps.request.installments?.filter(i => i.paidAt !== null).length ?? 0;
  const installmentsChanged = prevPaidInstallments !== nextPaidInstallments;

  return (
    prevProps.request.id === nextProps.request.id &&
    prevProps.request.status === nextProps.request.status &&
    prevProps.request.isAlreadyPaid === nextProps.request.isAlreadyPaid &&
    prevProps.request.invoiceLaunched === nextProps.request.invoiceLaunched &&
    prevProps.request.isUnplannedExpense === nextProps.request.isUnplannedExpense &&
    prevProps.request.dueDate === nextProps.request.dueDate &&
    !scheduleChanged &&
    !paidStatusChanged &&
    !installmentsChanged
  );
});

CardHeader.displayName = 'CardHeader';

