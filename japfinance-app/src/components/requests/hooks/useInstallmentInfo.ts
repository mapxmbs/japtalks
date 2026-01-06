import { useMemo } from 'react';
import { PaymentRequest } from '../../../services/types';

export interface InstallmentInfo {
  total: number;
  paid: number;
  unpaid: number;
  nextInstallment: {
    installmentNumber: number;
    dueDate: string;
    amount: number;
    isDownPayment: boolean;
  } | null;
  allInstallments: Array<{
    installmentNumber: number;
    dueDate: string | null;
    amount: number;
    paidAt: string | null;
    isDownPayment: boolean;
  }>;
}

/**
 * Hook para calcular e formatar informações de parcelas
 */
export const useInstallmentInfo = (request: PaymentRequest): InstallmentInfo | null => {
  return useMemo(() => {
    if (!request.installments || request.installments.length === 0) {
      return null;
    }

    const unpaidInstallments = request.installments.filter((i) => !i.paidAt);
    const paidInstallments = request.installments.filter((i) => i.paidAt);
    const totalInstallments = request.installments.length;

    // Encontrar próxima parcela pendente
    const nextInstallment = unpaidInstallments
      .sort((a, b) => {
        const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
        const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
        return dateA - dateB;
      })[0] || null;

    // Ordenar todas as parcelas por data
    const allInstallments = request.installments.sort((a, b) => {
      const dateA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
      const dateB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
      return dateA - dateB;
    });

    return {
      total: totalInstallments,
      paid: paidInstallments.length,
      unpaid: unpaidInstallments.length,
      nextInstallment: nextInstallment
        ? {
            installmentNumber: nextInstallment.installmentNumber,
            dueDate: nextInstallment.dueDate || '',
            amount: nextInstallment.amount,
            isDownPayment: nextInstallment.isDownPayment || false,
          }
        : null,
      allInstallments: allInstallments.map((inst) => ({
        installmentNumber: inst.installmentNumber,
        dueDate: inst.dueDate || null,
        amount: inst.amount,
        paidAt: inst.paidAt || null,
        isDownPayment: inst.isDownPayment || false,
      })),
    };
  }, [request.installments]);
};






