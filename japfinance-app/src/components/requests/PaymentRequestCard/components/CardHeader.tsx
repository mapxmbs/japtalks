import { memo } from 'react';
import { PaymentRequest } from '../../../../services/types';
import { StatusBadge } from '../../../ui/StatusBadge';
import { Calendar, Clock, CreditCard } from 'lucide-react';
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

  return (
    <header className="flex items-center gap-2 flex-wrap">
      <StatusBadge value={request.status} />
      {urgency && (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${urgency.className}`}>
          <Clock className="h-3 w-3" aria-hidden="true" />
          {urgency.label}
        </span>
      )}
      {/* Data de vencimento - Compacta */}
      {dueDate && (
        <div className="flex items-center gap-1 text-xs text-neutral-500">
          <Calendar className="h-3 w-3" />
          <span>
            {dueDate.toLocaleDateString('pt-BR', { 
              day: '2-digit', 
              month: '2-digit'
            })}
          </span>
        </div>
      )}
    </header>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.request.id === nextProps.request.id &&
    prevProps.request.status === nextProps.request.status
  );
});

CardHeader.displayName = 'CardHeader';

