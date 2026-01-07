import { useMemo } from 'react';
import { PaymentRequest } from '../../../services/types';
import { createLocalDate } from '../../../utils/transformers';

export interface UrgencyInfo {
  level: 'overdue' | 'urgent';
  label: string;
  className: string;
  daysUntilDue: number;
}

/**
 * Hook para calcular urgência de uma solicitação de pagamento
 * Retorna null se não houver urgência ou se for despesa de cartão
 */
export const usePaymentRequestUrgency = (request: PaymentRequest): UrgencyInfo | null => {
  return useMemo(() => {
    // Não mostrar urgência para despesas de cartão (são faturas mensais)
    if (request.paymentMethod === 'CARD') return null;
    
    // Não mostrar urgência se a solicitação já foi concluída (paga ou fechada)
    if (request.status === 'PAID' || request.status === 'CLOSED') return null;
    
    // Verificar se tem parcelas pendentes primeiro
    let displayDate: string | null = null;
    
    if (request.installments && request.installments.length > 0) {
      const unpaidInstallments = request.installments.filter(i => !i.paidAt);
      
      // Se todas as parcelas foram pagas, não mostrar urgência
      if (unpaidInstallments.length === 0) return null;
      
      if (unpaidInstallments.length > 0) {
        const nextInstallment = unpaidInstallments.sort((a, b) => {
          const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
          const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
          return dateA - dateB;
        })[0];
        displayDate = nextInstallment.dueDate || null;
      }
    }
    
    // Se não tem parcela pendente, usar data limite da solicitação
    if (!displayDate) {
      displayDate = request.dueDate || null;
    }
    
    if (!displayDate) return null;
    
    // Criar data local para evitar problemas de timezone
    const dueDate = createLocalDate(displayDate);
    if (!dueDate) return null;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dueDate.setHours(0, 0, 0, 0);
    
    const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return {
        level: 'overdue',
        label: request.paymentMethod === 'PIX' ? 'Fora do prazo' : 'Vencido',
        className: 'bg-error-50 text-error-700 border-error-200',
        daysUntilDue: diffDays,
      };
    }
    
    if (diffDays === 0) {
      return {
        level: 'urgent',
        label: request.paymentMethod === 'PIX' ? 'Prazo hoje' : 'Vence hoje',
        className: 'bg-warning-50 text-warning-700 border-warning-200',
        daysUntilDue: diffDays,
      };
    }
    
    if (diffDays <= 3) {
      return {
        level: 'urgent',
        label: request.paymentMethod === 'PIX' ? 'Prazo próximo' : 'Próximo do vencimento',
        className: 'bg-warning-50 text-warning-700 border-warning-200',
        daysUntilDue: diffDays,
      };
    }
    
    return null;
  }, [request.dueDate, request.paymentMethod, request.installments, request.status]);
};

