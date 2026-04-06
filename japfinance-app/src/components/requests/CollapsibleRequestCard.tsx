import { ReactNode } from 'react';
import clsx from 'clsx';
import { ChevronDown, Calendar, CheckCircle2 } from 'lucide-react';
import { DesignTokens } from '@japhub/shared';
import { PaymentRequest } from '../../services/types';
import { formatCurrencyBRL, formatDateLocal } from '../../utils/transformers';
import { getDisplayStatus, getStatusStyle, isRequestCompleted, isRequestRejected } from '../../utils/status';
import { StatusBadge } from '../ui/StatusBadge';

export interface CollapsibleRequestCardProps {
  request: PaymentRequest;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}

const BORDER_BY_TONE: Record<string, string> = {
  positive: 'border-l-success-500',
  warning: 'border-l-warning-500',
  error: 'border-l-error-500',
  info: 'border-l-info-500',
  neutral: 'border-l-japhub-gray-medium',
};

export function CollapsibleRequestCard({
  request,
  expanded,
  onToggle,
  children,
}: CollapsibleRequestCardProps) {
  const dueDate =
    request.installments?.[0]?.dueDate ??
    request.dueDate ??
    request.schedules?.[0]?.scheduledDate;
  const paidSchedule = request.schedules?.find((s) => s.status === 'PAID');
  const amount = request.amount ?? request.grossAmount ?? 0;

  const itemName =
    request.item ||
    request.expenseItem?.item ||
    request.itemCategory ||
    request.expenseType ||
    'Solicitação de pagamento';
  const supplierName = request.supplierName || request.physicalPersonName;
  const displayStatus = getDisplayStatus(request);
  const statusStyle = getStatusStyle(displayStatus);
  const borderColor = BORDER_BY_TONE[statusStyle.tone] || BORDER_BY_TONE.neutral;

  const isPaid = paidSchedule?.executedDate;
  const dateFormatted = isPaid
    ? formatDateLocal(paidSchedule.executedDate!)
    : dueDate
      ? formatDateLocal(dueDate)
      : null;

  const isOverdue =
    !isRequestCompleted(request) &&
    !isRequestRejected(request) &&
    dueDate &&
    new Date(dueDate) < new Date();

  return (
    <div
      className={clsx(
        'border-l-[3px] transition-all duration-200',
        borderColor,
        expanded ? 'bg-japhub-gray-light/20' : 'bg-white',
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        className={clsx(
          'w-full grid grid-cols-[auto_1fr_auto_auto_auto] items-center gap-x-4 px-5 py-3.5 text-left',
          'transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-inset',
          expanded
            ? 'bg-japhub-gray-light/30'
            : 'hover:bg-japhub-gray-light/40 hover:shadow-sm',
        )}
        aria-expanded={expanded}
      >
        <StatusBadge value={displayStatus} size="md" />

        <div className="min-w-0">
          <span
            className={clsx(
              'block truncate leading-snug font-sans text-sm font-semibold',
              DesignTokens.japhub.text.primary,
            )}
            title={itemName}
          >
            {itemName}
          </span>
          <span className="block font-sans tabular-nums text-sm text-japhub-gray-medium/70 leading-tight mt-0.5">
            #{request.id.slice(-6).toUpperCase()}
          </span>
        </div>

        {supplierName ? (
          <span
            className={clsx(
              'hidden sm:inline-flex items-center truncate max-w-[160px]',
              'rounded-md bg-japhub-gray-light px-2 py-0.5 text-sm font-medium',
              DesignTokens.japhub.text.secondary,
            )}
            title={supplierName}
          >
            {supplierName}
          </span>
        ) : (
          <span className="hidden sm:block" />
        )}

        {dateFormatted ? (
          <span
            className={clsx(
              'hidden md:inline-flex items-center gap-1.5 text-sm tabular-nums font-medium flex-shrink-0',
              isPaid
                ? 'text-success-700'
                : isOverdue
                  ? 'text-error-600'
                  : DesignTokens.japhub.text.secondary,
            )}
          >
            {isPaid ? (
              <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
            ) : (
              <Calendar className="h-3 w-3" strokeWidth={1.5} />
            )}
            {isPaid ? `Pago ${dateFormatted}` : dateFormatted}
          </span>
        ) : (
          <span className="hidden md:block" />
        )}

        <div className="flex items-center gap-3 flex-shrink-0">
          <span className={clsx('text-base font-bold tabular-nums tracking-tight', DesignTokens.japhub.text.primary)}>
            {formatCurrencyBRL(amount)}
          </span>
          <ChevronDown
            className={clsx(
              'h-4 w-4 flex-shrink-0 transition-transform duration-200',
              expanded ? 'rotate-180 text-japhub-gray-dark' : 'text-japhub-gray-medium/70',
            )}
            strokeWidth={2}
          />
        </div>
      </button>

      {expanded && (
        <div className="border-t border-japhub-gray-light bg-japhub-gray-light/30">
          {children}
        </div>
      )}
    </div>
  );
}
