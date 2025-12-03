import clsx from 'clsx';
import {
  getStatusStyle,
  getBudgetStatusStyle,
  getComplianceStatusStyle,
  getScheduleStatusStyle,
} from '../../utils/status';
import {
  PaymentBudgetStatus,
  PaymentComplianceStatus,
  PaymentRequestStatus,
  PaymentScheduleStatus,
} from '../../services/types';

type StatusKind = 'request' | 'budget' | 'compliance' | 'schedule';

interface StatusBadgeProps {
  value: PaymentRequestStatus | PaymentBudgetStatus | PaymentComplianceStatus | PaymentScheduleStatus;
  kind?: StatusKind;
  withDescription?: boolean;
}

export const StatusBadge = ({ value, kind = 'request', withDescription = false }: StatusBadgeProps) => {
  const style =
    kind === 'budget'
      ? getBudgetStatusStyle(value as PaymentBudgetStatus)
      : kind === 'compliance'
        ? getComplianceStatusStyle(value as PaymentComplianceStatus)
        : kind === 'schedule'
          ? getScheduleStatusStyle(value as PaymentScheduleStatus)
          : getStatusStyle(value as PaymentRequestStatus);

  return (
    <div className="inline-flex flex-col">
      <span
        className={clsx(
          'inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide',
          style.className,
        )}
      >
        {style.label}
      </span>
      {withDescription && style.description && (
        <span className="mt-1 text-xs text-japhub-gray-medium">{style.description}</span>
      )}
    </div>
  );
};

