import { differenceInCalendarDays } from 'date-fns';

interface TableDueDatePillProps {
  date: string;
}

export const TableDueDatePill = ({ date }: TableDueDatePillProps) => {
  const dueDate = new Date(date);
  const today = new Date();
  const diff = differenceInCalendarDays(dueDate, today);

  let label = '';
  let style = '';

  if (diff < 0) {
    label = 'Vencido';
    style = 'bg-error-50 text-error-700 border-error-200';
  } else if (diff === 0) {
    label = 'Hoje';
    style = 'bg-warning-50 text-warning-700 border-warning-200';
  } else if (diff <= 3) {
    label = 'Urgente';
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

