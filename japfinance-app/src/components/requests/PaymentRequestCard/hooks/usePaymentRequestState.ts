import { useMemo } from 'react';
import { PaymentRequest } from '../../../../services/types';
import { usePaymentRequestUrgency } from '../../hooks/usePaymentRequestUrgency';
import { useInstallmentInfo } from '../../hooks/useInstallmentInfo';

export interface PaymentRequestState {
  urgency: ReturnType<typeof usePaymentRequestUrgency>;
  installmentInfo: ReturnType<typeof useInstallmentInfo>;
  isCritical: boolean;
  isRejected: boolean;
  isPending: boolean;
  isCompleted: boolean;
}

/**
 * Hook consolidado para gerenciar todo o estado derivado de uma PaymentRequest
 */
export const usePaymentRequestState = (request: PaymentRequest): PaymentRequestState => {
  const urgency = usePaymentRequestUrgency(request);
  const installmentInfo = useInstallmentInfo(request);

  const isCritical = useMemo(
    () => urgency?.level === 'overdue' || urgency?.level === 'urgent',
    [urgency]
  );

  const isRejected = useMemo(
    () =>
      request.status === 'BUDGET_REJECTED' ||
      request.status === 'COMPLIANCE_REJECTED' ||
      request.status === 'CANCELED',
    [request.status]
  );

  const isPending = useMemo(
    () =>
      request.status === 'SUBMITTED' ||
      request.status === 'BUDGET_APPROVED' ||
      request.status === 'COMPLIANCE_PENDING' ||
      request.status === 'AWAITING_SCHEDULING',
    [request.status]
  );

  const isCompleted = useMemo(
    () => request.status === 'PAID' || request.status === 'CLOSED',
    [request.status]
  );

  return {
    urgency,
    installmentInfo,
    isCritical,
    isRejected,
    isPending,
    isCompleted,
  };
};






