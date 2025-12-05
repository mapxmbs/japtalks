import { useState } from 'react';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';

interface BulkCancelModalProps {
  selectedCount: number;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}

export const BulkCancelModal = ({ selectedCount, onConfirm, onClose }: BulkCancelModalProps) => {
  const [reason, setReason] = useState('');

  const handleConfirm = () => {
    if (reason.trim()) {
      onConfirm(reason);
    }
  };

  return (
    <OverlayModal onClose={onClose}>
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h2 className="mb-4 text-xl font-bold text-japhub-gray-dark">
          Cancelar {selectedCount} solicitação{selectedCount !== 1 ? 'ões' : ''}
        </h2>
        <p className="mb-4 text-sm text-japhub-gray-medium">
          Digite o motivo do cancelamento:
        </p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Motivo do cancelamento..."
          className="w-full rounded-lg border border-neutral-200 p-3 text-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
          rows={4}
        />
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" size="md" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="error"
            size="md"
            onClick={handleConfirm}
            disabled={!reason.trim()}
          >
            Confirmar Cancelamento
          </Button>
        </div>
      </div>
    </OverlayModal>
  );
};









