import clsx from 'clsx';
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

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-3 py-1 text-xs',
    lg: 'px-3.5 py-1.5 text-sm',
  };

  return (
    <div className="inline-flex flex-col items-start">
      <span
        className={clsx(
          'inline-flex items-center gap-1.5 rounded-full font-semibold uppercase tracking-wide border',
          sizeClasses[size],
          style.className,
        )}
        aria-label={`Status: ${style.label}${style.description ? ` - ${style.description}` : ''}`}
      >
        {style.label}
      </span>
      {withDescription && style.description && (
        <span className="mt-1 text-xs text-japhub-gray-medium leading-tight">{style.description}</span>
      )}
    </div>
  );
};

