import { useMemo } from 'react';
import { PaymentRequest, PaymentSchedule } from '../../../services/types';

export interface PaymentRequestActions {
  primaryAction: {
    label: string;
    handler: () => void;
  };
  canEdit: boolean;
  canCancel: boolean;
  canViewHistory: boolean;
}

interface UsePaymentRequestActionsProps {
  request: PaymentRequest;
  onCompliance?: (request: PaymentRequest) => void;
  onSchedule?: (request: PaymentRequest) => void;
  onExecute?: (schedule: PaymentSchedule, request: PaymentRequest) => void;
  onOpenDetails?: (request: PaymentRequest) => void;
}

/**
 * Hook para determinar ações disponíveis para uma solicitação
 */
export const usePaymentRequestActions = ({
  request,
  onCompliance,
  onSchedule,
  onExecute,
  onOpenDetails,
}: UsePaymentRequestActionsProps): PaymentRequestActions => {
  return useMemo(() => {
    // Determinar ação primária baseada no status
    let primaryLabel = 'Detalhes';
    let primaryHandler = () => onOpenDetails?.(request);

    if (request.status === 'COMPLIANCE_PENDING' && onCompliance) {
      primaryLabel = 'Concluir compliance';
      primaryHandler = () => onCompliance(request);
    } else if (request.status === 'SCHEDULED' && onExecute) {
      // Priorizar "Registrar pagamento" para status SCHEDULED
      primaryLabel = 'Registrar pagamento';
      primaryHandler = () => {
        const schedule = request.schedules?.[0];
        // Sempre chamar onExecute, mesmo sem schedule, pois a função pode buscar a schedule internamente
        onExecute(schedule || {} as PaymentSchedule, request);
      };
    } else if (request.status === 'AWAITING_SCHEDULING' && onExecute) {
      // Para AWAITING_SCHEDULING, também pode registrar pagamento se houver onExecute
      primaryLabel = 'Registrar pagamento';
      primaryHandler = () => {
        const schedule = request.schedules?.[0];
        // Sempre chamar onExecute, mesmo sem schedule, pois a função pode buscar a schedule internamente
        onExecute(schedule || {} as PaymentSchedule, request);
      };
    } else if (
      (request.status === 'AWAITING_SCHEDULING' || request.status === 'COMPLIANCE_APPROVED') &&
      onSchedule
    ) {
      // Se não houver onExecute, usar onSchedule para programar
      primaryLabel = 'Programar pagamento';
      primaryHandler = () => onSchedule(request);
    }

    // Determinar ações secundárias
    const canEdit =
      request.status !== 'CANCELED' &&
      request.status !== 'PAID' &&
      request.status !== 'CLOSED' &&
      !(request.complianceReviews?.[0]?.status === 'APPROVED');

    const canCancel =
      request.status !== 'CANCELED' &&
      request.status !== 'PAID' &&
      request.status !== 'CLOSED';

    return {
      primaryAction: {
        label: primaryLabel,
        handler: primaryHandler,
      },
      canEdit,
      canCancel,
      canViewHistory: true, // Sempre disponível se callback existir
    };
  }, [request, onCompliance, onSchedule, onExecute, onOpenDetails]);
};

