import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Loader2 } from 'lucide-react';
import type { TyrePosition, Vehicle } from '@/types/vehicle';
import { Button } from '@/components/ui/Button';
import { POSITION_LABELS, STANDARD_POSITIONS } from './TyrePositionBadge';

interface TyreInstallFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (params: { vehicleId: string; position: TyrePosition; mileageNow: number }) => Promise<void>;
  vehicles: Vehicle[];
  tyreName: string;
}

export function TyreInstallForm({ isOpen, onClose, onSubmit, vehicles, tyreName }: TyreInstallFormProps) {
  const [vehicleId, setVehicleId] = useState('');
  const [position, setPosition] = useState<TyrePosition | ''>('');
  const [mileageNow, setMileageNow] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const positions = STANDARD_POSITIONS.map((p) => [p, POSITION_LABELS[p]] as [TyrePosition, string]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleId || !position || !mileageNow) return;
    setIsSubmitting(true);
    try {
      await onSubmit({ vehicleId, position: position as TyrePosition, mileageNow: Number(mileageNow) });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const inp = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 focus:border-japhub-gray-dark';
  const lbl = 'block text-xs font-medium text-gray-700 mb-1';

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-xl shadow-card w-full max-w-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Instalar Pneu</h2>
            <p className="text-xs text-gray-500 mt-0.5">{tyreName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-3">
          <div>
            <label className={lbl}>Veículo *</label>
            <select value={vehicleId} onChange={(e) => { setVehicleId(e.target.value); setPosition(''); }} required className={inp}>
              <option value="">Selecionar veículo...</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>{v.plate} — {v.brand} {v.model}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={lbl}>Posição *</label>
            <select value={position} onChange={(e) => setPosition(e.target.value as TyrePosition)} required className={inp}>
              <option value="">Selecionar posição...</option>
              {positions.map(([pos, label]) => (
                <option key={pos} value={pos}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={lbl}>Km atual do veículo *</label>
            <input type="number" min="0" required value={mileageNow} onChange={(e) => setMileageNow(e.target.value)} className={inp} placeholder="Ex: 45000" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={onClose}>Cancelar</Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-1" />}
              Instalar
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
