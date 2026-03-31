import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import {
  getStatusStyle,
  getBudgetStatusStyle,
  getComplianceStatusStyle,
  getScheduleStatusStyle,
  DisplayPaymentStatus,
} from '../../utils/status';
import {
  PaymentBudgetStatus,
  PaymentComplianceStatus,
  PaymentScheduleStatus,
} from '../../services/types';

type StatusKind = 'request' | 'budget' | 'compliance' | 'schedule';

interface StatusBadgeProps {
  value: DisplayPaymentStatus | PaymentBudgetStatus | PaymentComplianceStatus | PaymentScheduleStatus;
  kind?: StatusKind;
  withDescription?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const StatusBadge = ({ 
  value, 
  kind = 'request', 
  withDescription = false,
  size = 'md'
}: StatusBadgeProps) => {
  const style =
    kind === 'budget'
      ? getBudgetStatusStyle(value as PaymentBudgetStatus)
      : kind === 'compliance'
        ? getComplianceStatusStyle(value as PaymentComplianceStatus)
        : kind === 'schedule'
          ? getScheduleStatusStyle(value as PaymentScheduleStatus)
          : getStatusStyle(value as DisplayPaymentStatus);

  /** sm/md: caption (text-xs); lg: corpo auxiliar (text-sm) — alinhado ao DS e listas densas */
  const sizeClasses = {
    sm: 'px-1.5 py-0.5 text-xs gap-1',
    md: 'px-2 py-0.5 text-xs gap-1.5',
    lg: 'px-2.5 py-1 text-sm gap-1.5',
  };

  const dotSizes = {
    sm: 'w-1 h-1',
    md: 'w-1.5 h-1.5',
    lg: 'w-2 h-2',
  };

  return (
    <div className="inline-flex flex-col items-start">
      <span
        className={clsx(
          'inline-flex items-center rounded-md font-medium border',
          sizeClasses[size],
          style.className,
        )}
        aria-label={`Status: ${style.label}${style.description ? ` - ${style.description}` : ''}`}
      >
        <span className={clsx('rounded-full flex-shrink-0', dotSizes[size], style.dotClassName)} />
        {style.label}
      </span>
      {withDescription && style.description && (
        <span className={clsx('mt-1 leading-tight', DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary)}>
          {style.description}
        </span>
      )}
    </div>
  );
};
