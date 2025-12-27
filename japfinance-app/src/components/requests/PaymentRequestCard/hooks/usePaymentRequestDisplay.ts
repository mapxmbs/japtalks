import { useMemo } from 'react';
import { PaymentRequest } from '../../../../services/types';
import {
  formatPaymentRequestTitle,
  formatPaymentRequestAmount,
  formatPaymentRequestScheduledDate,
  formatPaymentRequestCreatedAt,
  formatSecondaryInfo,
} from '../../utils/paymentRequestFormatters';

export interface PaymentRequestDisplay {
  title: string;
  amount: string;
  scheduledDate: string | null;
  createdAt: string;
  secondaryInfo: string[];
  description: string | null;
}

/**
 * Hook para formatar e preparar dados de exibição de uma PaymentRequest
 */
export const usePaymentRequestDisplay = (request: PaymentRequest): PaymentRequestDisplay => {
  return useMemo(() => {
    return {
      title: formatPaymentRequestTitle(request),
      amount: formatPaymentRequestAmount(request),
      scheduledDate: formatPaymentRequestScheduledDate(request),
      createdAt: formatPaymentRequestCreatedAt(request),
      secondaryInfo: formatSecondaryInfo(request),
      description: request.description || null,
    };
  }, [
    request.item,
    request.expenseItem?.item,
    request.expenseType,
    request.itemCategory,
    request.description,
    request.amount,
    request.grossAmount,
    request.schedules,
    request.createdAt,
    request.supplierName,
    request.costCenter,
    request.requester?.name,
    request.documentNumber,
  ]);
};

