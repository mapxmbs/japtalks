import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Loader2 } from 'lucide-react';
import type { Tyre, TyreFormData, TyrePosition, Vehicle } from '@/types/vehicle';
import { Button } from '@/components/ui/Button';
import { POSITION_LABELS, STANDARD_POSITIONS } from './TyrePositionBadge';

interface TyreFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: TyreFormData, id?: string) => Promise<void>;
  initialTyre?: Tyre | null;
  vehicles?: Vehicle[];
}

const POSITIONS = STANDARD_POSITIONS.map((p) => [p, POSITION_LABELS[p]] as [TyrePosition, string]);

export function TyreFormModal({ isOpen, onClose, onSubmit, initialTyre, vehicles = [] }: TyreFormModalProps) {
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [size, setSize] = useState('');
  const [dotCode, setDotCode] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [purchaseCost, setPurchaseCost] = useState('');
  const [mileageAtInstall, setMileageAtInstall] = useState('');
  const [kmAlertThreshold, setKmAlertThreshold] = useState('');
  const [treadDepthMm, setTreadDepthMm] = useState('');
  const [notes, setNotes] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [position, setPosition] = useState<TyrePosition | ''>('');
  const [installNow, setInstallNow] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialTyre) {
      setBrand(initialTyre.brand);
      setModel(initialTyre.model);
      setSize(initialTyre.size);
      setDotCode(initialTyre.dotCode ?? '');
      setPurchaseDate(initialTyre.purchaseDate ? initialTyre.purchaseDate.slice(0, 10) : '');
      setPurchaseCost(initialTyre.purchaseCost != null ? String(initialTyre.purchaseCost) : '');
      setMileageAtInstall(initialTyre.mileageAtInstall != null ? String(initialTyre.mileageAtInstall) : '');
      setKmAlertThreshold(initialTyre.kmAlertThreshold != null ? String(initialTyre.kmAlertThreshold) : '');
      setTreadDepthMm(initialTyre.treadDepthMm != null ? String(initialTyre.treadDepthMm) : '');
      setNotes(initialTyre.notes ?? '');
      setVehicleId(initialTyre.vehicleId ?? '');
      setPosition(initialTyre.position ?? '');
      setInstallNow(false);
    } else {
      setBrand('');
      setModel('');
      setSize('');
      setDotCode('');
      setPurchaseDate('');
      setPurchaseCost('');
      setMileageAtInstall('');
      setKmAlertThreshold('');
      setTreadDepthMm('');
      setNotes('');
      setVehicleId('');
      setPosition('');
      setInstallNow(false);
    }
  }, [isOpen, initialTyre]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const data: TyreFormData = {
        brand: brand.trim(),
        model: model.trim(),
        size: size.trim(),
        dotCode: dotCode.trim() || undefined,
        purchaseDate: purchaseDate ? new Date(purchaseDate).toISOString() : undefined,
        purchaseCost: purchaseCost ? Number(purchaseCost) : undefined,
        mileageAtInstall: mileageAtInstall ? Number(mileageAtInstall) : undefined,
        kmAlertThreshold: kmAlertThreshold ? Number(kmAlertThreshold) : undefined,
        treadDepthMm: treadDepthMm ? Number(treadDepthMm) : undefined,
        notes: notes.trim() || undefined,
        vehicleId: (installNow && vehicleId) ? vehicleId : undefined,
        position: (installNow && position) ? position as TyrePosition : undefined,
      };
      await onSubmit(data, initialTyre?.id);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const inp = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 focus:border-japhub-gray-dark';
  const lbl = 'block text-xs font-medium text-gray-700 mb-1';

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <h2 className="text-base font-semibold text-gray-900">
            {initialTyre ? 'Editar Pneu' : 'Novo Pneu'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form id="tyre-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={lbl}>Marca *</label>
              <input type="text" value={brand} onChange={(e) => setBrand(e.target.value)} required className={inp} placeholder="Bridgestone" />
            </div>
            <div>
              <label className={lbl}>Modelo *</label>
              <input type="text" value={model} onChange={(e) => setModel(e.target.value)} required className={inp} placeholder="Ecopia EP150" />
            </div>
            <div>
              <label className={lbl}>Tamanho *</label>
              <input type="text" value={size} onChange={(e) => setSize(e.target.value)} required className={inp} placeholder="205/65R15" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Código DOT</label>
              <input type="text" value={dotCode} onChange={(e) => setDotCode(e.target.value)} className={inp} placeholder="DOT XXXX" />
            </div>
            <div>
              <label className={lbl}>Data de compra</label>
              <input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className={inp} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Custo de compra (R$)</label>
              <input type="number" min="0" step="0.01" value={purchaseCost} onChange={(e) => setPurchaseCost(e.target.value)} className={inp} placeholder="0,00" />
            </div>
            <div>
              <label className={lbl}>Alerta km (sobrescreve padrão)</label>
              <input type="number" min="0" step="1000" value={kmAlertThreshold} onChange={(e) => setKmAlertThreshold(e.target.value)} className={inp} placeholder="40000" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Sulco atual (mm)</label>
              <input type="number" min="0" step="0.1" value={treadDepthMm} onChange={(e) => setTreadDepthMm(e.target.value)} className={inp} placeholder="8.0" />
            </div>
            <div>
              <label className={lbl}>Km na instalação</label>
              <input type="number" min="0" value={mileageAtInstall} onChange={(e) => setMileageAtInstall(e.target.value)} className={inp} placeholder="0" />
            </div>
          </div>

          <div>
            <label className={lbl}>Observações</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={inp} />
          </div>

          {/* Install now toggle */}
          {!initialTyre && vehicles.length > 0 && (
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={installNow}
                  onChange={(e) => setInstallNow(e.target.checked)}
                  className="rounded"
                />
                <span className="text-sm text-gray-700 font-medium">Instalar imediatamente em um veículo</span>
              </label>
              {installNow && (
                <div className="grid grid-cols-2 gap-3 mt-3 pl-5">
                  <div>
                    <label className={lbl}>Veículo</label>
                    <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className={inp}>
                      <option value="">Selecionar...</option>
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.id}>{v.plate} — {v.brand} {v.model}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={lbl}>Posição</label>
                    <select value={position} onChange={(e) => setPosition(e.target.value as TyrePosition)} className={inp}>
                      <option value="">Selecionar...</option>
                      {POSITIONS.map(([pos, label]) => (
                        <option key={pos} value={pos}>{label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}
        </form>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 shrink-0">
          <Button variant="outline" type="button" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit" form="tyre-form" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {initialTyre ? 'Salvar' : 'Criar pneu'}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
