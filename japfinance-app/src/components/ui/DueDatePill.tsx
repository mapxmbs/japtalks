import { differenceInCalendarDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getDueDateLabel, createLocalDate } from '../../utils/transformers';

interface DueDatePillProps {
  date: string | null | undefined;
  paymentMethod?: 'PIX' | 'BOLETO' | 'CARD' | 'TED' | 'TRANSFER' | 'TEF' | 'ENCONTRO_DE_CONTAS' | 'ARQUIVO_BANCARIO' | 'DINHEIRO' | 'DINHEIRO_LOGISTICA' | 'DEBITO_AUTOMATICO' | null;
}

export const DueDatePill = ({ date, paymentMethod }: DueDatePillProps) => {
  if (!date) return null;
  
  // Criar data local para evitar problemas de timezone
  const dueDate = createLocalDate(date);
  if (!dueDate) return null;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = differenceInCalendarDays(dueDate, today);

  let label = '';
  let style = '';

  const isPrazoMethod = paymentMethod === 'PIX' || paymentMethod === 'ENCONTRO_DE_CONTAS' || paymentMethod === 'ARQUIVO_BANCARIO';
  
  if (diff < 0) {
    label = `Em atraso há ${Math.abs(diff)} dia(s)`;
    style = 'bg-error-50 text-error-700 border-error-200';
  } else if (diff === 0) {
    label = isPrazoMethod ? 'Prazo hoje' : 'Vence hoje';
    style = 'bg-warning-50 text-warning-700 border-warning-200';
  } else if (diff <= 3) {
    label = isPrazoMethod ? `Prazo em ${diff} dia(s)` : `Vence em ${diff} dia(s)`;
    style = 'bg-warning-50 text-warning-700 border-warning-200';
  } else {
    label = isPrazoMethod ? `Prazo em ${diff} dia(s)` : `Vence em ${diff} dia(s)`;
    style = 'bg-success-50 text-success-700 border-success-200';
  }

  const formattedDate = format(dueDate, "dd 'de' MMM", { locale: ptBR });
  const dateLabel = getDueDateLabel(paymentMethod);

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-semibold uppercase tracking-wide ${style}`}>
        {label}
      </span>
      <span className="text-sm text-japhub-gray-medium">{dateLabel}: {formattedDate}</span>
    </div>
  );
};

