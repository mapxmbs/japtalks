import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Trash2, GripVertical, MapPin, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Route, RouteFormData, RouteStatus } from '@/types/vehicle';
import { Vehicle, Driver } from '@/types/vehicle';
import { routesApi } from '@/services/vehicleApi';

interface StopInput {
  sequence: number;
  clientName: string;
  address: string;
  plannedArrival: string;
  notes: string;
  lat?: number;
  lng?: number;
}

interface RouteFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: RouteFormData, id?: string) => Promise<void>;
  vehicles: Vehicle[];
  drivers: Driver[];
  initialRoute?: Route | null;
}

const STATUS_OPTIONS: { value: RouteStatus; label: string }[] = [
  { value: 'planned', label: 'Planejada' },
  { value: 'in_progress', label: 'Em andamento' },
  { value: 'completed', label: 'Concluída' },
  { value: 'cancelled', label: 'Cancelada' },
];

export const RouteForm: React.FC<RouteFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  vehicles,
  drivers,
  initialRoute,
}) => {
  const [name, setName] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [plannedDate, setPlannedDate] = useState('');
  const [status, setStatus] = useState<RouteStatus>('planned');
  const [notes, setNotes] = useState('');
  const [stops, setStops] = useState<StopInput[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [geocodingIdx, setGeocodingIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (initialRoute) {
      setName(initialRoute.name);
      setVehicleId(initialRoute.vehicleId ?? '');
      setDriverId(initialRoute.driverId ?? '');
      setPlannedDate(initialRoute.plannedDate.slice(0, 16));
      setStatus(initialRoute.status);
      setNotes(initialRoute.notes ?? '');
      setStops(
        initialRoute.stops.map((s) => ({
          sequence: s.sequence,
          clientName: s.clientName,
          address: s.address,
          plannedArrival: s.plannedArrival ? s.plannedArrival.slice(0, 16) : '',
          notes: s.notes ?? '',
        }))
      );
    } else {
      setName('');
      setVehicleId('');
      setDriverId('');
      const now = new Date();
      now.setMinutes(0, 0, 0);
      setPlannedDate(now.toISOString().slice(0, 16));
      setStatus('planned');
      setNotes('');
      setStops([]);
    }
  }, [isOpen, initialRoute]);

  if (!isOpen) return null;

  const addStop = () => {
    setStops((prev) => [
      ...prev,
      { sequence: prev.length + 1, clientName: '', address: '', plannedArrival: '', notes: '' },
    ]);
  };

  const removeStop = (idx: number) => {
    setStops((prev) => prev.filter((_, i) => i !== idx).map((s, i) => ({ ...s, sequence: i + 1 })));
  };

  const updateStop = (idx: number, field: keyof StopInput, value: string) => {
    setStops((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };

  const geocodeStop = async (idx: number) => {
    const stop = stops[idx];
    if (!stop?.address.trim()) return;
    setGeocodingIdx(idx);
    try {
      // Use the backend geocode-stops endpoint on a temp route is not possible here.
      // Use a direct Nominatim call from the frontend instead.
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(stop.address)}&format=json&limit=1&countrycodes=br`;
      const res = await fetch(url, { headers: { 'User-Agent': 'japfleet/1.0' } });
      if (res.ok) {
        const data = await res.json() as Array<{ lat: string; lon: string }>;
        if (data.length > 0 && data[0]) {
          const lat = parseFloat(data[0].lat);
          const lng = parseFloat(data[0].lon);
          setStops((prev) => prev.map((s, i) => (i === idx ? { ...s, lat, lng } : s)));
        }
      }
    } catch {
      // silently fail
    } finally {
      setGeocodingIdx(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const data: RouteFormData = {
        name,
        vehicleId: vehicleId || undefined,
        driverId: driverId || undefined,
        plannedDate: new Date(plannedDate).toISOString(),
        status,
        notes: notes || undefined,
        stops: stops
          .filter((s) => s.clientName.trim() && s.address.trim())
          .map((s) => ({
            sequence: s.sequence,
            clientName: s.clientName.trim(),
            address: s.address.trim(),
            lat: s.lat,
            lng: s.lng,
            plannedArrival: s.plannedArrival ? new Date(s.plannedArrival).toISOString() : undefined,
            notes: s.notes || undefined,
          })),
      };
      await onSubmit(data, initialRoute?.id);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 focus:border-japhub-gray-dark';
  const labelClass = 'block text-sm font-medium text-gray-700 mb-1';

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <h2 className="text-lg font-semibold text-gray-900">
            {initialRoute ? 'Editar Rota' : 'Criar Rota'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form id="route-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          <div>
            <label className={labelClass}>Nome da rota *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Ex: Entrega Sul — Segunda"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Veículo</label>
              <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className={inputClass}>
                <option value="">Não atribuído</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.plate} — {v.brand} {v.model}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Motorista</label>
              <select value={driverId} onChange={(e) => setDriverId(e.target.value)} className={inputClass}>
                <option value="">Não atribuído</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Data e hora planejada *</label>
              <input
                type="datetime-local"
                value={plannedDate}
                onChange={(e) => setPlannedDate(e.target.value)}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Status *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RouteStatus)}
                className={inputClass}
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Observações</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className={inputClass}
            />
          </div>

          {/* Stops */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Paradas ({stops.length})</span>
              <button
                type="button"
                onClick={addStop}
                className="inline-flex items-center gap-1 text-xs font-medium text-green-600 hover:text-green-700"
              >
                <Plus className="w-3.5 h-3.5" /> Adicionar parada
              </button>
            </div>
            <div className="space-y-3">
              {stops.map((stop, idx) => (
                <div key={idx} className="p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-2">
                  <div className="flex items-center gap-2 mb-1">
                    <GripVertical className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="text-xs font-semibold text-gray-500 uppercase">Parada {idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeStop(idx)}
                      className="ml-auto p-1 text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={stop.clientName}
                    onChange={(e) => updateStop(idx, 'clientName', e.target.value)}
                    placeholder="Nome do cliente / destinatário"
                    className={inputClass}
                  />
                  <div className="flex gap-2 items-start">
                    <input
                      type="text"
                      value={stop.address}
                      onChange={(e) => updateStop(idx, 'address', e.target.value)}
                      placeholder="Endereço completo"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => geocodeStop(idx)}
                      disabled={geocodingIdx === idx || !stop.address.trim()}
                      title="Geocodificar endereço"
                      className="shrink-0 p-2 text-gray-500 hover:text-blue-600 disabled:opacity-40 border border-gray-300 rounded-lg"
                    >
                      {geocodingIdx === idx
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <MapPin className="w-4 h-4" />}
                    </button>
                  </div>
                  {stop.lat != null && stop.lng != null && (
                    <p className="text-xs text-green-600 flex items-center gap-1 -mt-1">
                      <MapPin className="w-3 h-3" />
                      {stop.lat.toFixed(5)}, {stop.lng.toFixed(5)}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-gray-500 mb-0.5">Chegada prevista</label>
                      <input
                        type="datetime-local"
                        value={stop.plannedArrival}
                        onChange={(e) => updateStop(idx, 'plannedArrival', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-0.5">Observação</label>
                      <input
                        type="text"
                        value={stop.notes}
                        onChange={(e) => updateStop(idx, 'notes', e.target.value)}
                        placeholder="Obs..."
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </form>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 shrink-0">
          <Button variant="outline" type="button" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit" form="route-form" isLoading={isSubmitting}>
            {initialRoute ? 'Salvar alterações' : 'Criar rota'}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};
