import { ReactNode } from 'react';
import clsx from 'clsx';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { DesignTokens } from '@japhub/shared';
import { PaymentRequest } from '../../services/types';
import { formatCurrencyBRL, formatDateLocal } from '../../utils/transformers';
import { getDisplayStatus } from '../../utils/status';
import { StatusBadge } from '../ui/StatusBadge';

export interface CollapsibleRequestCardProps {
  request: PaymentRequest;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/**
 * Envolve um card de solicitação em um bloco retrátil: header clicável com resumo,
 * conteúdo (ex.: PaymentRequestCard) só visível quando expandido.
 * Mesmo padrão visual dos meses em Despesas de Cartão: rounded-2xl, shadow-md.
 */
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
  const label =
    request.supplierName ||
    request.item ||
    request.itemCategory ||
    request.expenseType ||
    'Solicitação';
  const displayStatus = getDisplayStatus(request);

  const dateLabel = paidSchedule?.executedDate
    ? `Pago em ${formatDateLocal(paidSchedule.executedDate)}`
    : dueDate
      ? `Vence em ${formatDateLocal(dueDate)}`
      : null;

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white shadow-md overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-4 p-5 text-left hover:bg-zinc-50/80 transition-colors rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3 flex-wrap min-w-0">
          <StatusBadge value={displayStatus} />
          {dateLabel && (
            <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>
              {dateLabel}
            </span>
          )}
          <span className={clsx(DesignTokens.typography.label, '!text-sm !text-japhub-text !font-semibold')}>
            {formatCurrencyBRL(amount)}
          </span>
          <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium truncate')}>
            {label}
          </span>
        </div>
        <span className="flex-shrink-0 text-japhub-gray-medium">
          {expanded ? (
            <ChevronUp className="h-5 w-5" strokeWidth={2} />
          ) : (
            <ChevronDown className="h-5 w-5" strokeWidth={2} />
          )}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-zinc-100 px-0">
          {children}
        </div>
      )}
    </div>
  );
}
