import { memo } from 'react';
import { PaymentRequest } from '../../../../services/types';
import { StatusBadge } from '../../../ui/StatusBadge';
import { Calendar, Clock, CreditCard, FileCheck } from 'lucide-react';
import { useInstallmentInfo } from '../../hooks/useInstallmentInfo';
import { usePaymentRequestUrgency } from '../../hooks/usePaymentRequestUrgency';

interface CardHeaderProps {
  request: PaymentRequest;
}

export const CardHeader = memo(({ request }: CardHeaderProps) => {
  const installmentInfo = useInstallmentInfo(request);
  const urgency = usePaymentRequestUrgency(request);

  const nextInstallment = installmentInfo?.nextInstallment;
  const isInstallmentDate = !!nextInstallment;
  
  // Determinar data de vencimento para exibição
  const dueDate = isInstallmentDate && nextInstallment?.dueDate
    ? new Date(nextInstallment.dueDate)
    : request.dueDate
    ? new Date(request.dueDate)
    : null;

  // Formatar data para exibição
  const formattedDate = dueDate 
    ? dueDate.toLocaleDateString('pt-BR', { 
        day: '2-digit', 
        month: '2-digit',
        year: 'numeric'
      })
    : null;

  // Verificar se há data programada diferente da data limite
  const scheduledSchedule = request.schedules?.find(s => 
    s.status === 'SCHEDULED' || s.status === 'PENDING'
  );
  
  const scheduledDate = scheduledSchedule?.scheduledDate 
    ? new Date(scheduledSchedule.scheduledDate)
    : null;

  // Comparar datas (apenas o dia, ignorando hora)
  const isScheduledDateDifferent = scheduledDate && dueDate && (() => {
    const scheduledDateOnly = new Date(scheduledDate);
    scheduledDateOnly.setHours(0, 0, 0, 0);
    const dueDateOnly = new Date(dueDate);
    dueDateOnly.setHours(0, 0, 0, 0);
    return scheduledDateOnly.getTime() !== dueDateOnly.getTime();
  })();

  const formattedScheduledDate = scheduledDate
    ? scheduledDate.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      })
    : null;

  return (
    <header className="flex items-center gap-2 flex-wrap">
      <StatusBadge value={request.status} />
      {urgency && (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${urgency.className}`}>
          <Clock className="h-3 w-3" aria-hidden="true" />
          {urgency.label}
        </span>
      )}
      {/* Badge especial para entrada */}
      {nextInstallment && nextInstallment.isDownPayment && formattedDate && (
        <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700">
          <Calendar className="h-3 w-3" aria-hidden="true" />
          Entrada vence em {formattedDate}
        </span>
      )}
      {/* Data de vencimento - Compacta (apenas se não for entrada) */}
      {dueDate && (!nextInstallment || !nextInstallment.isDownPayment) && (
        <div className="flex items-center gap-1 text-xs text-neutral-500">
          <Calendar className="h-3 w-3" />
          <span>
            Vence em {dueDate.toLocaleDateString('pt-BR', { 
              day: '2-digit', 
              month: '2-digit'
            })}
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

  return (
    prevProps.request.id === nextProps.request.id &&
    prevProps.request.status === nextProps.request.status &&
    prevProps.request.invoiceLaunched === nextProps.request.invoiceLaunched &&
    prevProps.request.dueDate === nextProps.request.dueDate &&
    !scheduleChanged
  );
});

CardHeader.displayName = 'CardHeader';

