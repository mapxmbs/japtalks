import { PaymentRequestType } from '../../services/types';

interface TypeBadgeProps {
  type: PaymentRequestType;
}

const TYPE_STYLES: Record<PaymentRequestType, { label: string; className: string; description: string }> = {
  INTERNAL: {
    label: 'Pagamento Interno',
    className: 'bg-japhub-gray-dark text-white border border-japhub-gray-dark',
    description: 'Requer validação orçamentária obrigatória',
  },
  SUPPLIER: {
    label: 'Fornecedor',
    className: 'bg-info-50 text-info-700 border border-info-200',
    description: 'Vai direto para compliance',
  },
  BILLS: {
    label: 'Contas',
    className: 'bg-warning-50 text-warning-700 border border-warning-200',
    description: 'Vai direto para compliance',
  },
};

export const TypeBadge = ({ type }: TypeBadgeProps) => {
  const style = TYPE_STYLES[type];
  return (
    <div className="inline-flex flex-col">
      <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${style.className}`}>
        {style.label}
      </span>
      <span className="mt-1 text-[11px] text-japhub-gray-medium">{style.description}</span>
    </div>
  );
};

