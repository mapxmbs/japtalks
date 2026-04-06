import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const RETIRE_REASONS = [
  'Desgaste normal',
  'Dano irreparável',
  'Recall',
  'Corte / furo irreparável',
  'Outro',
];

interface TyreRetireFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (params: { mileageNow: number; reason: string }) => Promise<void>;
  tyreName: string;
}

export function TyreRetireForm({ isOpen, onClose, onSubmit, tyreName }: TyreRetireFormProps) {
  const [mileageNow, setMileageNow] = useState('');
  const [reason, setReason] = useState(RETIRE_REASONS[0]!);
  const [customReason, setCustomReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mileageNow) return;
    setIsSubmitting(true);
    try {
      const finalReason = reason === 'Outro' ? (customReason.trim() || 'Outro') : reason;
      await onSubmit({ mileageNow: Number(mileageNow), reason: finalReason });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const inp = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500';
  const lbl = 'block text-xs font-medium text-gray-700 mb-1';

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-xl shadow-card w-full max-w-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Aposentar Pneu</h2>
            <p className="text-xs text-gray-500 mt-0.5">{tyreName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-3">
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
            Esta ação é irreversível. O pneu será marcado como aposentado e removido do veículo.
          </div>
          <div>
            <label className={lbl}>Km atual *</label>
            <input type="number" min="0" required value={mileageNow} onChange={(e) => setMileageNow(e.target.value)} className={inp} placeholder="Ex: 80000" />
          </div>
          <div>
            <label className={lbl}>Motivo *</label>
            <select value={reason} onChange={(e) => setReason(e.target.value)} className={inp}>
              {RETIRE_REASONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          {reason === 'Outro' && (
            <div>
              <label className={lbl}>Descreva o motivo</label>
              <input type="text" value={customReason} onChange={(e) => setCustomReason(e.target.value)} className={inp} placeholder="Descreva..." />
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={onClose}>Cancelar</Button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Aposentar pneu
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
