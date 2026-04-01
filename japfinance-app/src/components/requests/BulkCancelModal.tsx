import { useState } from 'react';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';

interface BulkCancelModalProps {
  selectedCount: number;
  onConfirm: (reason: string) => void;
  onClose: () => void;
  isOpen: boolean;
}

export const BulkCancelModal = ({ selectedCount, onConfirm, onClose, isOpen }: BulkCancelModalProps) => {
  const [reason, setReason] = useState('');

  const handleConfirm = () => {
    if (reason.trim()) {
      onConfirm(reason);
    }
  };

  return (
    <OverlayModal isOpen={isOpen} onClose={onClose} title={`Cancelar ${selectedCount} solicitação${selectedCount !== 1 ? 'ões' : ''}`}>
      <div className="w-full max-w-md">
        <p className="mb-4 text-sm text-japhub-gray-medium">
          Digite o motivo do cancelamento:
        </p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Motivo do cancelamento..."
          className="w-full rounded-lg border border-japhub-gray-light p-3 text-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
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









