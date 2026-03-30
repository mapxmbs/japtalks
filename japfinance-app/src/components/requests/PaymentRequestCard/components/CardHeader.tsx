import { memo, useMemo } from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { PaymentRequest } from '../../../../services/types';
import { StatusBadge } from '../../../ui/StatusBadge';
import { AlertCircle, Calendar, Clock, FileCheck } from 'lucide-react';
import { useInstallmentInfo } from '../../hooks/useInstallmentInfo';
import { usePaymentRequestUrgency } from '../../hooks/usePaymentRequestUrgency';
import { formatDateLocal } from '../../../../utils/transformers';
import { getDisplayStatus } from '../../../../utils/status';

interface CardHeaderProps {
  request: PaymentRequest;
}

const tagBase = 'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium border';

export const CardHeader = memo(({ request }: CardHeaderProps) => {
  const installmentInfo = useInstallmentInfo(request);
  const urgency = usePaymentRequestUrgency(request);

  const displayStatus = useMemo(
    () => getDisplayStatus(request),
    [request.status, request.schedules, request.isAlreadyPaid, request.installments]
  );

  const nextInstallment = installmentInfo?.nextInstallment;
  const isInstallmentDate = !!nextInstallment;
  
  const dueDateString = isInstallmentDate && nextInstallment?.dueDate
    ? nextInstallment.dueDate
    : request.dueDate
    ? request.dueDate
    : null;

  const formattedDate = dueDateString 
    ? formatDateLocal(dueDateString)
    : null;

  const scheduledSchedule = request.schedules?.find(s => 
    s.status === 'SCHEDULED' || s.status === 'PENDING'
  );
  
  const scheduledDateString = scheduledSchedule?.scheduledDate || null;

  const isScheduledDateDifferent = scheduledDateString && dueDateString && (() => {
    if (!scheduledDateString || !dueDateString) return false;
    const scheduledDateOnly = scheduledDateString.split('T')[0];
    const dueDateOnly = dueDateString.split('T')[0];
    return scheduledDateOnly !== dueDateOnly;
  })();

  const formattedScheduledDate = scheduledDateString
    ? formatDateLocal(scheduledDateString)
    : null;

  return (
    <header className="flex items-center gap-1.5 flex-wrap pb-1">
      <StatusBadge value={displayStatus} size="sm" />
      {urgency && (
        <span className={clsx(tagBase, urgency.className)}>
          <Clock className="h-3 w-3" aria-hidden="true" />
          {urgency.label}
        </span>
      )}
      {nextInstallment && nextInstallment.isDownPayment && formattedDate && (
        <span className={clsx(tagBase, 'bg-info-50/60 text-info-700 border-info-200/80')}>
          <Calendar className="h-3 w-3" aria-hidden="true" />
          Entrada {request.paymentMethod === 'PIX' ? 'prazo' : 'vence'} em {formattedDate}
        </span>
      )}
      {dueDateString && (!nextInstallment || !nextInstallment.isDownPayment) && (
        <span className={clsx(DesignTokens.typography.bodySmall, '!text-[11px] !text-japhub-gray-medium flex items-center gap-1')}>
          <Calendar className="h-3 w-3" />
          {request.paymentMethod === 'PIX' ? 'Prazo' : 'Vence'} em {formatDateLocal(dueDateString).split('/').slice(0, 2).join('/')}
        </span>
      )}
      {isScheduledDateDifferent && formattedScheduledDate && (
        <span className={clsx(tagBase, 'bg-info-50/60 text-info-700 border-info-200/80')}>
          <Calendar className="h-3 w-3" aria-hidden="true" />
          Programado para {formattedScheduledDate}
        </span>
      )}
      {request.isUnplannedExpense && (
        <span className={clsx(tagBase, 'bg-warning-50/60 text-warning-700 border-warning-200/80')}>
          <AlertCircle className="h-3 w-3" aria-hidden="true" />
          Não previsto
        </span>
      )}
      {request.invoiceLaunched && (
        <span className={clsx(tagBase, 'bg-success-50/60 text-success-700 border-success-200/80')}>
          <FileCheck className="h-3 w-3" aria-hidden="true" />
          NF Lançada
        </span>
      )}
    </header>
  );
}, (prevProps, nextProps) => {
  const prevSchedule = prevProps.request.schedules?.find(s => 
    s.status === 'SCHEDULED' || s.status === 'PENDING'
  );
  const nextSchedule = nextProps.request.schedules?.find(s => 
    s.status === 'SCHEDULED' || s.status === 'PENDING'
  );
  const scheduleChanged = prevSchedule?.scheduledDate !== nextSchedule?.scheduledDate;

  const prevHasPaid = prevProps.request.schedules?.some(s => s.status === 'PAID') ?? false;
  const nextHasPaid = nextProps.request.schedules?.some(s => s.status === 'PAID') ?? false;
  const paidStatusChanged = prevHasPaid !== nextHasPaid;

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
