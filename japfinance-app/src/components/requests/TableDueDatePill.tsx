import { differenceInCalendarDays } from 'date-fns';
import { PaymentRequestStatus, PaymentInstallment, PaymentMethod } from '../../services/types';
import { createLocalDate } from '../../utils/transformers';

interface TableDueDatePillProps {
  date: string;
  status?: PaymentRequestStatus;
  installments?: PaymentInstallment[];
  paymentMethod?: PaymentMethod | null;
}

export const TableDueDatePill = ({ date, status, installments, paymentMethod }: TableDueDatePillProps) => {
  // Não mostrar como vencido se a solicitação já foi concluída
  const isCompleted = status === 'PAID' || status === 'CLOSED';
  
  // Se tem parcelas e todas foram pagas, não mostrar como vencido
  const allInstallmentsPaid = installments && installments.length > 0 
    ? installments.every(i => !!i.paidAt)
    : false;
  
  // Determinar data de vencimento para verificação
  let displayDate = date;
  if (installments && installments.length > 0 && !allInstallmentsPaid) {
    const unpaidInstallments = installments.filter(i => !i.paidAt);
    if (unpaidInstallments.length > 0) {
      const nextInstallment = unpaidInstallments.sort((a, b) => {
        const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
        const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
        return dateA - dateB;
      })[0];
      if (nextInstallment?.dueDate) {
        displayDate = nextInstallment.dueDate;
      }
    }
  }
  
  // Criar datas locais para evitar problemas de timezone
  const dueDate = createLocalDate(displayDate);
  if (!dueDate) return null;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = differenceInCalendarDays(dueDate, today);

  let label = '';
  let style = '';

  // Se está concluída ou todas as parcelas foram pagas, não mostrar como vencido
  if (isCompleted || allInstallmentsPaid) {
    label = dueDate.toLocaleDateString('pt-BR');
    style = 'bg-success-50 text-success-700 border-success-200';
  } else if (diff < 0) {
    // PIX não "vence", apenas passa da data limite
    label = paymentMethod === 'PIX' ? 'Fora do prazo' : 'Vencido';
    style = 'bg-error-50 text-error-700 border-error-200';
  } else if (diff === 0) {
    label = 'Hoje';
    style = 'bg-warning-50 text-warning-700 border-warning-200';
  } else if (diff <= 3) {
    label = paymentMethod === 'PIX' ? 'Prazo próximo' : 'Próximo do vencimento';
    style = 'bg-warning-50 text-warning-700 border-warning-200';
  } else {
    label = dueDate.toLocaleDateString('pt-BR');
    style = 'bg-success-50 text-success-700 border-success-200';
  }

  return (
    <div className="inline-flex flex-col items-start">
      <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${style}`}>
        {label}
      </span>
    </div>
  );
};

