import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { VehicleFine, VehicleFineFormData, FineStatus } from '@/types/vehicle';
import { Vehicle, Driver } from '@/types/vehicle';

interface FineFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: VehicleFineFormData, id?: string) => Promise<void>;
  vehicles: Vehicle[];
  drivers?: Driver[];
  initialFine?: VehicleFine | null;
  defaultVehicleId?: string;
}

const STATUS_OPTIONS: { value: FineStatus; label: string }[] = [
  { value: 'pending', label: 'Pendente' },
  { value: 'paid', label: 'Paga' },
  { value: 'contested', label: 'Contestada' },
];

export const FineForm: React.FC<FineFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  vehicles,
  drivers = [],
  initialFine,
  defaultVehicleId,
}) => {
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [points, setPoints] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState<FineStatus>('pending');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialFine) {
      setVehicleId(initialFine.vehicleId);
      setDriverId(initialFine.driverId ?? '');
      setDate(initialFine.date.slice(0, 10));
      setDescription(initialFine.description);
      setPoints(initialFine.points !== undefined && initialFine.points !== null ? String(initialFine.points) : '');
      setAmount(String(initialFine.amount));
      setStatus(initialFine.status);
      setNotes(initialFine.notes ?? '');
    } else {
      setVehicleId(defaultVehicleId ?? '');
      setDriverId('');
      setDate(new Date().toISOString().slice(0, 10));
      setDescription('');
      setPoints('');
      setAmount('');
      setStatus('pending');
      setNotes('');
    }
  }, [isOpen, initialFine, defaultVehicleId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const data: VehicleFineFormData = {
        vehicleId,
        driverId: driverId || undefined,
        date,
        description,
        points: points ? Number(points) : undefined,
        amount: Number(amount),
        status,
        notes: notes || undefined,
      };
      await onSubmit(data, initialFine?.id);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 focus:border-japhub-gray-dark';
  const labelClass = 'block text-sm font-medium text-gray-700 mb-1';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-xl shadow-card w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">
            {initialFine ? 'Editar Multa' : 'Adicionar Multa'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          <div>
            <label className={labelClass}>Veículo *</label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              required
              className={inputClass}
            >
              <option value="">Selecione um veículo</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plate} — {v.brand} {v.model}
                </option>
              ))}
            </select>
          </div>

          {drivers.length > 0 && (
            <div>
              <label className={labelClass}>Motorista</label>
              <select
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                className={inputClass}
              >
                <option value="">Não informado</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Data da infração *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Status *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as FineStatus)}
                required
                className={inputClass}
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Descrição / Infração *</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              placeholder="Ex: Excesso de velocidade — Art. 218"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Valor (R$) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                placeholder="0,00"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Pontos na CNH</label>
              <input
                type="number"
                min="0"
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                placeholder="0"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Observações</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Informações adicionais..."
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" isLoading={isSubmitting}>
              {initialFine ? 'Salvar alterações' : 'Adicionar multa'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
