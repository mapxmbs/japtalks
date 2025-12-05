import { useState } from 'react';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';
import { PaymentRequestStatus } from '../../services/types';

interface BulkStatusChangeModalProps {
  selectedCount: number;
  onConfirm: (status: PaymentRequestStatus) => void;
  onClose: () => void;
}

const STATUS_OPTIONS: Array<{ value: PaymentRequestStatus; label: string }> = [
  { value: 'SUBMITTED', label: 'Submetida' },
  { value: 'BUDGET_APPROVED', label: 'Aprovada (Orçamento)' },
  { value: 'COMPLIANCE_APPROVED', label: 'Aprovada (Compliance)' },
  { value: 'SCHEDULED', label: 'Programada' },
  { value: 'PAID', label: 'Paga' },
];

export const BulkStatusChangeModal = ({
  selectedCount,
  onConfirm,
  onClose,
}: BulkStatusChangeModalProps) => {
  const [selectedStatus, setSelectedStatus] = useState<PaymentRequestStatus>('SUBMITTED');

  return (
    <OverlayModal onClose={onClose}>
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h2 className="mb-4 text-xl font-bold text-japhub-gray-dark">
          Alterar status de {selectedCount} solicitação{selectedCount !== 1 ? 'ões' : ''}
        </h2>
        <p className="mb-4 text-sm text-japhub-gray-medium">
          Selecione o novo status:
        </p>
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value as PaymentRequestStatus)}
          className="w-full rounded-lg border border-neutral-200 p-3 text-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" size="md" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" size="md" onClick={() => onConfirm(selectedStatus)}>
            Confirmar
          </Button>
        </div>
      </div>
    </OverlayModal>
  );
};









