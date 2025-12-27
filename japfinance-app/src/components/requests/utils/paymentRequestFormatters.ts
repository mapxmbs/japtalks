import { PaymentRequest } from '../../../services/types';
import { formatCurrencyBRL } from '../../../utils/transformers';

/**
 * Utilitários para formatação de dados de PaymentRequest
 */

export const formatPaymentRequestTitle = (request: PaymentRequest): string => {
  // Priorizar o nome do item (campo mais importante)
  return (
    request.item ||
    request.expenseItem?.item ||
    request.expenseType ||
    request.itemCategory ||
    request.description?.substring(0, 50) ||
    'Solicitação de pagamento'
  );
};

export const formatPaymentRequestAmount = (request: PaymentRequest): string => {
  return formatCurrencyBRL(request.amount ?? request.grossAmount);
};

export const formatPaymentRequestScheduledDate = (
  request: PaymentRequest
): string | null => {
  if (!request.schedules || request.schedules.length === 0) return null;
  return new Date(request.schedules[0].scheduledDate).toLocaleDateString('pt-BR');
};

export const formatPaymentRequestCreatedAt = (request: PaymentRequest): string => {
  return new Date(request.createdAt).toLocaleDateString('pt-BR');
};

/**
 * Formata informações secundárias em uma string compacta
 */
export const formatSecondaryInfo = (request: PaymentRequest): string[] => {
  const info: string[] = [];
  
  if (request.supplierName) {
    info.push(request.supplierName);
  }
  
  if (request.costCenter) {
    info.push(request.costCenter);
  }
  
  if (request.requester?.name) {
    info.push(request.requester.name);
  }
  
  if (request.documentNumber) {
    info.push(request.documentNumber);
  }
  
  return info;
};

