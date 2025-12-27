import { PaymentRequest } from '../../services/types';
import { StatusBadge } from '../ui/StatusBadge';
import { DueDatePill } from '../ui/DueDatePill';
import { Clock, CreditCard } from 'lucide-react';
import { memo } from 'react';
import { useInstallmentInfo } from './hooks/useInstallmentInfo';
import { usePaymentRequestUrgency } from './hooks/usePaymentRequestUrgency';

interface PaymentRequestCardHeaderProps {
  request: PaymentRequest;
  isHovered: boolean;
  onOpenDetails: () => void;
}

const PaymentRequestCardHeaderComponent = ({
  request,
  isHovered,
  onOpenDetails,
}: PaymentRequestCardHeaderProps) => {
  const installmentInfo = useInstallmentInfo(request);
  const urgency = usePaymentRequestUrgency(request);
  
  const nextInstallment = installmentInfo?.nextInstallment;
  const isInstallmentDate = !!nextInstallment;

  return (
    <header className="flex flex-wrap items-center gap-2 pb-2 border-b border-neutral-200">
      <StatusBadge value={request.status} />
      {/* Mostrar data da próxima parcela se houver, senão mostrar data limite */}
      {isInstallmentDate && nextInstallment ? (
        <div className="inline-flex items-center gap-1 rounded border border-info-200 bg-info-50 px-2 py-0.5 text-xs text-info-700">
          <CreditCard className="h-3 w-3" />
          <span>
            {nextInstallment.isDownPayment ? 'Entrada' : `${nextInstallment.installmentNumber}ª`} vence em{' '}
            {new Date(nextInstallment.dueDate).toLocaleDateString('pt-BR')}
          </span>
        </div>
      ) : request.dueDate ? (
        <DueDatePill date={request.dueDate} />
      ) : null}
      {urgency && (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${urgency.className}`}>
          <Clock className="h-3 w-3" aria-hidden="true" />
          {urgency.label}
        </span>
      )}
    </header>
  );
};

PaymentRequestCardHeaderComponent.displayName = 'PaymentRequestCardHeader';

export const PaymentRequestCardHeader = memo(PaymentRequestCardHeaderComponent, (prevProps, nextProps) => {
  return prevProps.request.id === nextProps.request.id && 
         prevProps.request.status === nextProps.request.status;
});





