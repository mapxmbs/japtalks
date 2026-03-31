import { useState } from 'react';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';
import { PaymentRequestStatus } from '../../services/types';

interface BulkStatusChangeModalProps {
  selectedCount: number;
  onConfirm: (status: PaymentRequestStatus) => void;
  onClose: () => void;
  isOpen: boolean;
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
  isOpen,
}: BulkStatusChangeModalProps) => {
  const [selectedStatus, setSelectedStatus] = useState<PaymentRequestStatus>('SUBMITTED');

  return (
    <OverlayModal isOpen={isOpen} onClose={onClose} title={`Alterar status de ${selectedCount} solicitação${selectedCount !== 1 ? 'ões' : ''}`}>
      <div className="w-full max-w-md">
        <p className="mb-4 text-sm text-japhub-gray-medium">
          Selecione o novo status:
        </p>
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value as PaymentRequestStatus)}
          className="w-full rounded-lg border border-japhub-gray-light p-3 text-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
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









