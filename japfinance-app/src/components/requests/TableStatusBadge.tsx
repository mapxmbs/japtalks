import { PaymentRequestStatus } from '../../services/types';
import { getStatusStyle } from '../../utils/status';

interface TableStatusBadgeProps {
  status: PaymentRequestStatus;
}

export const TableStatusBadge = ({ status }: TableStatusBadgeProps) => {
  const style = getStatusStyle(status);

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${style.className}`}
    >
      {style.label}
    </span>
  );
};

