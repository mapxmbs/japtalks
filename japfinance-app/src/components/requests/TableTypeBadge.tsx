import { PaymentRequestType } from '../../services/types';

interface TableTypeBadgeProps {
  type: PaymentRequestType;
}

const TYPE_STYLES: Record<PaymentRequestType, { label: string; className: string }> = {
  INTERNAL: {
    label: 'Interno',
    className: 'bg-japhub-gray-dark text-white border border-japhub-gray-dark',
  },
  SUPPLIER: {
    label: 'Fornecedor',
    className: 'bg-info-50 text-info-700 border border-info-200',
  },
  BILLS: {
    label: 'Contas',
    className: 'bg-warning-50 text-warning-700 border border-warning-200',
  },
};

export const TableTypeBadge = ({ type }: TableTypeBadgeProps) => {
  const style = TYPE_STYLES[type];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${style.className}`}>
      {style.label}
    </span>
  );
};

