import { PaymentRequest, PaymentSchedule } from '../../services/types';
import { useState, useMemo } from 'react';
import { PaymentRequestCardHeader } from './PaymentRequestCardHeader';
import { PaymentRequestCardContent } from './PaymentRequestCardContent';
import { PaymentRequestCardFooter } from './PaymentRequestCardFooter';

interface PaymentRequestCardProps {
  request: PaymentRequest;
  onCompliance?: (request: PaymentRequest) => void;
  onSchedule?: (request: PaymentRequest) => void;
  onExecute?: (schedule: PaymentSchedule, request: PaymentRequest) => void;
  onOpenDetails?: (request: PaymentRequest) => void;
  onViewHistory?: (request: PaymentRequest) => void;
  onCancel?: (request: PaymentRequest) => void;
  onEdit?: (request: PaymentRequest) => void;
  hidePrimaryAction?: boolean;
}

export const PaymentRequestCard = ({
  request,
  onCompliance,
  onSchedule,
  onExecute,
  onOpenDetails,
  onViewHistory,
  onCancel,
  onEdit,
  hidePrimaryAction = false,
}: PaymentRequestCardProps) => {
  const nextActionLabel =
    request.status === 'COMPLIANCE_PENDING'
      ? 'Concluir compliance'
      : request.status === 'AWAITING_SCHEDULING'
      ? 'Programar pagamento'
      : request.status === 'SCHEDULED'
      ? onExecute ? 'Registrar pagamento' : 'Detalhes'
      : 'Detalhes';

  const handlePrimaryAction = () => {
    if (request.status === 'COMPLIANCE_PENDING') {
      onCompliance?.(request);
      return;
    }
    if (request.status === 'AWAITING_SCHEDULING' || request.status === 'COMPLIANCE_APPROVED') {
      onSchedule?.(request);
      return;
    }
    if (request.status === 'SCHEDULED' && onExecute) {
      // Sempre delega para o handler de execução; ele decide como buscar a schedule correta.
      onExecute?.(
        request.schedules && request.schedules.length > 0
          ? request.schedules[0]
          : (undefined as any),
        request
      );
      return;
    }
    onOpenDetails?.(request);
  };

  // Memoizar estados críticos para estilização do card
  // Despesas de cartão não devem mostrar urgência/vencimento (são faturas mensais)
  const urgency = useMemo(() => {
    // Não mostrar urgência para despesas de cartão
    if (request.paymentMethod === 'CARD') return null;
    
    if (!request.dueDate) return null;
    const dueDate = new Date(request.dueDate);
    const today = new Date();
    const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return { level: 'overdue' };
    if (diffDays <= 3) return { level: 'urgent' };
    return null;
  }, [request.dueDate, request.paymentMethod]);

  const isCritical = useMemo(() => urgency?.level === 'overdue' || urgency?.level === 'urgent', [urgency]);
  const isRejected = useMemo(() => 
    request.status === 'BUDGET_REJECTED' || 
    request.status === 'COMPLIANCE_REJECTED' || 
    request.status === 'CANCELED',
    [request.status]
  );

  const [isHovered, setIsHovered] = useState(false);

  return (
    <div 
      className={`card-surface overflow-hidden p-4 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 md:p-5 relative ${
        isCritical 
          ? 'border-l-4 border-l-warning-500 bg-gradient-to-r from-warning-50/30 to-transparent' 
          : isRejected
          ? 'border-l-4 border-l-error-500 bg-gradient-to-r from-error-50/30 to-transparent'
          : ''
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex flex-col gap-4 md:gap-5">
        <PaymentRequestCardHeader
          request={request}
          isHovered={isHovered}
          onOpenDetails={() => onOpenDetails?.(request)}
        />

        <PaymentRequestCardContent request={request} />

        <PaymentRequestCardFooter
          request={request}
          onOpenDetails={() => onOpenDetails?.(request)}
          onViewHistory={() => onViewHistory?.(request)}
          onCancel={() => onCancel?.(request)}
          onEdit={() => onEdit?.(request)}
          onPrimaryAction={handlePrimaryAction}
          primaryActionLabel={nextActionLabel}
          hidePrimaryAction={hidePrimaryAction}
        />
      </div>
    </div>
  );
};

