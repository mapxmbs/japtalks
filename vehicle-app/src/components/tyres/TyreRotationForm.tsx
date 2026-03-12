import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Loader2 } from 'lucide-react';
import type { TyrePosition } from '@/types/vehicle';
import { Button } from '@/components/ui/Button';
import { POSITION_LABELS, BASIC_POSITIONS, DUAL_REAR_POSITIONS } from './TyrePositionBadge';

interface TyreRotationFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (params: { toPosition: TyrePosition; mileageNow: number; notes?: string }) => Promise<void>;
  tyreName: string;
  currentPosition?: TyrePosition | null;
  hasDualRear?: boolean;
}

export function TyreRotationForm({ isOpen, onClose, onSubmit, tyreName, currentPosition, hasDualRear }: TyreRotationFormProps) {
  const [toPosition, setToPosition] = useState<TyrePosition | ''>('');
  const [mileageNow, setMileageNow] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const positions = (hasDualRear ? DUAL_REAR_POSITIONS : BASIC_POSITIONS)
    .map((p) => [p, POSITION_LABELS[p]] as [TyrePosition, string]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toPosition || !mileageNow) return;
    setIsSubmitting(true);
    try {
      await onSubmit({ toPosition: toPosition as TyrePosition, mileageNow: Number(mileageNow), notes: notes || undefined });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const inp = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500';
  const lbl = 'block text-xs font-medium text-gray-700 mb-1';

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Registrar Rotação</h2>
            <p className="text-xs text-gray-500 mt-0.5">{tyreName}{currentPosition ? ` — de: ${POSITION_LABELS[currentPosition]}` : ''}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-3">
          <div>
            <label className={lbl}>Nova posição *</label>
            <select value={toPosition} onChange={(e) => setToPosition(e.target.value as TyrePosition)} required className={inp}>
              <option value="">Selecionar posição...</option>
              {positions.filter(([p]) => p !== 'STOCK' && p !== currentPosition).map(([pos, label]) => (
                <option key={pos} value={pos}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={lbl}>Km atual *</label>
            <input type="number" min="0" required value={mileageNow} onChange={(e) => setMileageNow(e.target.value)} className={inp} placeholder="Ex: 50000" />
          </div>
          <div>
            <label className={lbl}>Observações</label>
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className={inp} placeholder="Opcional" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={onClose}>Cancelar</Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-1" />}
              Registrar
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
