import { PaymentRequest } from '../../services/types';
import { StatusBadge } from '../ui/StatusBadge';
import { DueDatePill } from '../ui/DueDatePill';
import { Button } from '../ui/Button';
import { Clock, CreditCard } from 'lucide-react';
import { useMemo, useState } from 'react';
import { createLocalDate } from '../../utils/transformers';

interface PaymentRequestCardHeaderProps {
  request: PaymentRequest;
  isHovered: boolean;
  onOpenDetails: () => void;
}

export const PaymentRequestCardHeader = ({
  request,
  isHovered,
  onOpenDetails,
}: PaymentRequestCardHeaderProps) => {
  // Calcular próxima parcela pendente se houver parcelas
  const nextInstallment = useMemo(() => {
    if (!request.installments || request.installments.length === 0) return null;
    
    const unpaidInstallments = request.installments.filter(i => !i.paidAt);
    if (unpaidInstallments.length === 0) return null;
    
    // Ordenar por data de vencimento
    const sorted = unpaidInstallments.sort((a, b) => {
      const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
      const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
      return dateA - dateB;
    });
    
    return sorted[0];
  }, [request.installments]);

  // Se tem parcelas, usar data da próxima parcela; senão, usar data limite da solicitação
  const displayDate = nextInstallment?.dueDate || request.dueDate;
  const isInstallmentDate = !!nextInstallment;

  // Memoizar cálculo de urgência baseado na data de exibição (próxima parcela ou data limite)
  const urgency = useMemo(() => {
    // Não mostrar urgência para despesas de cartão
    if (request.paymentMethod === 'CARD') return null;
    
    // Não mostrar urgência se a solicitação já foi concluída (paga ou fechada)
    if (request.status === 'PAID' || request.status === 'CLOSED') return null;
    
    // Se tem parcelas e todas foram pagas, não mostrar urgência
    if (request.installments && request.installments.length > 0) {
      const unpaidInstallments = request.installments.filter(i => !i.paidAt);
      if (unpaidInstallments.length === 0) return null;
    }
    
    if (!displayDate) return null;
    
    // Criar data local para evitar problemas de timezone
    const dueDate = createLocalDate(displayDate);
    if (!dueDate) return null;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dueDate.setHours(0, 0, 0, 0);
    
    const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    const isPrazoMethod = request.paymentMethod === 'PIX' || request.paymentMethod === 'ENCONTRO_DE_CONTAS' || request.paymentMethod === 'ARQUIVO_BANCARIO';
    
    if (diffDays < 0) {
      const label = isPrazoMethod ? 'Fora do prazo' : 'Vencido';
      return { level: 'overdue', label, className: 'bg-error-50 text-error-700 border-error-200' };
    }
    if (diffDays === 0) {
      const label = isPrazoMethod ? 'Prazo hoje' : 'Vence hoje';
      return { level: 'urgent', label, className: 'bg-warning-50 text-warning-700 border-warning-200' };
    }
    if (diffDays <= 3) {
      const label = isPrazoMethod ? 'Prazo próximo' : 'Próximo do vencimento';
      return { level: 'urgent', label, className: 'bg-warning-50 text-warning-700 border-warning-200' };
    }
    return null;
  }, [displayDate, request.paymentMethod, request.status, request.installments]);

  return (
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-japhub-gray-light pb-4">
      <div className="flex flex-wrap items-start gap-2">
        <StatusBadge value={request.status} />
        {/* Mostrar data da próxima parcela se houver, senão mostrar data limite */}
        {isInstallmentDate && nextInstallment ? (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-info-200 bg-info-50 px-2.5 py-1 text-xs font-medium text-info-700">
            <CreditCard className="h-3.5 w-3.5" />
            <span>
              {nextInstallment.isDownPayment ? 'Entrada' : `${nextInstallment.installmentNumber}ª parcela`} {(request.paymentMethod === 'PIX' || request.paymentMethod === 'ENCONTRO_DE_CONTAS' || request.paymentMethod === 'ARQUIVO_BANCARIO') ? 'prazo' : 'vence'} em{' '}
              <strong>{new Date(nextInstallment.dueDate).toLocaleDateString('pt-BR')}</strong>
            </span>
          </div>
        ) : (
          <DueDatePill date={request.dueDate} paymentMethod={request.paymentMethod || null} />
        )}
        {urgency && (
          <div className="inline-flex flex-col items-start">
            <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold md:px-2.5 md:py-1 ${urgency.className}`}>
              <Clock className="h-3 w-3 md:h-3.5 md:w-3.5" aria-hidden="true" />
              {urgency.label}
            </span>
            <span className="text-xs text-japhub-gray-medium leading-tight mt-1 invisible">
              {isInstallmentDate ? 'Próxima parcela' : (request.paymentMethod === 'BOLETO' ? 'Vencimento do boleto' : 'Data limite')}
            </span>
          </div>
        )}
      </div>
    </header>
  );
};





