import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Trash2, Loader2, Zap, ChevronLeft, MapPin } from 'lucide-react';
import { RouteMapView } from './RouteMapView';
import {
  Route,
  RouteStop,
  AIRoutePreviewRequest,
  AIRoutePreviewResult,
  AIRoutePreviewStop,
  Vehicle,
  Driver,
} from '@/types/vehicle';
import { routesApi, vehicleApi } from '@/services/vehicleApi';

interface AIRouteWizardProps {
  onClose: () => void;
  onSaved: (route: Route) => void;
}

interface WizardStop {
  id: string;
  clientName: string;
  address: string;
  lat?: number;
  lng?: number;
  /** 'pin' = extracted from URL/coords (precise); 'found' = Nominatim found (UX only, not sent to backend) */
  geoStatus?: 'pin' | 'found';
  priority: boolean;
  serviceTimeMin: number;
}

/**
 * Try to extract lat/lng from a Google Maps URL or a raw "lat,lng" string.
 * Returns null if the input doesn't look like either.
 */
function extractCoordsFromInput(input: string): { lat: number; lng: number } | null {
  const trimmed = input.trim();

  // Google Maps place coords: !3d-3.12345!4d-60.12345 (highest precision)
  const placeMatch = trimmed.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (placeMatch?.[1] && placeMatch?.[2]) {
    return { lat: parseFloat(placeMatch[1]), lng: parseFloat(placeMatch[2]) };
  }

  // Google Maps @lat,lng (map view)
  const atMatch = trimmed.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch?.[1] && atMatch?.[2]) {
    return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };
  }

  // maps?q=lat,lng
  const qMatch = trimmed.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (qMatch?.[1] && qMatch?.[2]) {
    return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };
  }

  // Plain "lat, lng" or "lat lng"
  const plainMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)$/);
  if (plainMatch?.[1] && plainMatch?.[2]) {
    const lat = parseFloat(plainMatch[1]);
    const lng = parseFloat(plainMatch[2]);
    // Sanity check: valid lat/lng range
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat, lng };
    }
  }

  return null;
}

const inputClass =
  'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 focus:border-japhub-gray-dark';
const labelClass = 'block text-sm font-medium text-gray-700 mb-1';

function formatETA(isoString: string): string {
  try {
    const d = new Date(isoString);
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${h}h${m}`;
  } catch {
    return '—';
  }
}

function previewStopToRouteStop(s: AIRoutePreviewStop, routeId: string): RouteStop {
  return {
    id: `preview-${s.sequence}`,
    routeId,
    sequence: s.sequence,
    clientName: s.clientName,
    address: s.address,
    lat: s.lat,
    lng: s.lng,
    plannedArrival: s.plannedArrival,
    actualArrival: null,
    status: 'pending',
    receiptPhotoUrl: null,
    notes: null,
    distanceFromPrevKm: s.distanceFromPrevKm,
    durationFromPrevMin: s.durationFromPrevMin,
    googleMapsUrl: s.googleMapsUrl ?? null,
    wazeUrl: s.wazeUrl ?? null,
    priority: s.priority,
    serviceTimeMin: s.serviceTimeMin,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export const AIRouteWizard: React.FC<AIRouteWizardProps> = ({ onClose, onSaved }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 fields
  const [name, setName] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [plannedDate, setPlannedDate] = useState(() => {
    const now = new Date();
    now.setMinutes(0, 0, 0);
    return now.toISOString().slice(0, 16);
  });
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);

  // Origin (departure address)
  const [originAddress, setOriginAddress] = useState('');
  const [originLat, setOriginLat] = useState<number | undefined>();
  const [originLng, setOriginLng] = useState<number | undefined>();
  const [geocodingOrigin, setGeocodingOrigin] = useState(false);
  const [originGeoStatus, setOriginGeoStatus] = useState<'pin' | 'found' | undefined>();

  // Step 2 fields
  const [stops, setStops] = useState<WizardStop[]>([
    { id: crypto.randomUUID(), clientName: '', address: '', priority: false, serviceTimeMin: 10, geoStatus: undefined },
  ]);
  const [geocodingIdx, setGeocodingIdx] = useState<number | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);

  // Step 3
  const [preview, setPreview] = useState<AIRoutePreviewResult | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Load vehicles and drivers on mount
  useEffect(() => {
    vehicleApi.listVehicles({ isActive: true }).then(setVehicles).catch(() => {});
    vehicleApi.listDrivers().then(setDrivers).catch(() => {});
  }, []);

  const canGoNext1 = name.trim().length > 0 && plannedDate.length > 0;
  const canCalculate = stops.every((s) => s.clientName.trim() && s.address.trim());

  // Stop management
  const addStop = () => {
    setStops((prev) => [
      ...prev,
      { id: crypto.randomUUID(), clientName: '', address: '', priority: false, serviceTimeMin: 10, geoStatus: undefined },
    ]);
  };

  const removeStop = (idx: number) => {
    setStops((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateStop = <K extends keyof WizardStop>(idx: number, field: K, value: WizardStop[K]) => {
    setStops((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };

  const geocodeStop = async (idx: number) => {
    const stop = stops[idx];
    if (!stop?.address.trim()) return;

    // 1. Try to extract coords from a Google Maps URL or "lat,lng" string
    const pinCoords = extractCoordsFromInput(stop.address.trim());
    if (pinCoords) {
      setStops((prev) =>
        prev.map((s, i) =>
          i === idx ? { ...s, lat: pinCoords.lat, lng: pinCoords.lng, geoStatus: 'pin' } : s
        )
      );
      return;
    }

    // 2. Regular text address — call Nominatim for UX indicator only.
    //    Do NOT set lat/lng so the backend runs its full geocoding chain.
    setGeocodingIdx(idx);
    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(stop.address)}&format=json&limit=1&countrycodes=br`;
      const res = await fetch(url, { headers: { 'User-Agent': 'japfleet/1.0' } });
      if (res.ok) {
        const data = (await res.json()) as Array<{ lat: string; lon: string }>;
        const found = data.length > 0;
        // Only update geoStatus (UX indicator). lat/lng intentionally NOT set.
        setStops((prev) =>
          prev.map((s, i) =>
            i === idx ? { ...s, lat: undefined, lng: undefined, geoStatus: found ? 'found' : undefined } : s
          )
        );
      }
    } catch {
      // silently fail
    } finally {
      setGeocodingIdx(null);
    }
  };

  const geocodeOrigin = async () => {
    if (!originAddress.trim()) return;

    // 1. Try to extract coords from a Google Maps URL or "lat,lng" string
    const pinCoords = extractCoordsFromInput(originAddress.trim());
    if (pinCoords) {
      setOriginLat(pinCoords.lat);
      setOriginLng(pinCoords.lng);
      setOriginGeoStatus('pin');
      return;
    }

    // 2. Regular text address — Nominatim for UX only; coords intentionally not pinned
    //    (backend will run full geocoding chain via originAddress string)
    setGeocodingOrigin(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(originAddress)}&format=json&limit=1&countrycodes=br`;
      const res = await fetch(url, { headers: { 'User-Agent': 'japfleet/1.0' } });
      if (res.ok) {
        const data = (await res.json()) as Array<{ lat: string; lon: string }>;
        const found = data.length > 0;
        // Only update UX status; do NOT set lat/lng
        setOriginLat(undefined);
        setOriginLng(undefined);
        setOriginGeoStatus(found ? 'found' : undefined);
      }
    } catch {
      // silently fail
    } finally {
      setGeocodingOrigin(false);
    }
  };

  const handleCalculate = async () => {
    setIsCalculating(true);
    setCalcError(null);
    try {
      const payload: AIRoutePreviewRequest = {
        vehicleId: vehicleId || undefined,
        driverId: driverId || undefined,
        plannedDate: new Date(plannedDate).toISOString(),
        stops: stops.map((s) => ({
          clientName: s.clientName.trim(),
          address: s.address.trim(),
          lat: s.lat,
          lng: s.lng,
          priority: s.priority,
          serviceTimeMin: s.serviceTimeMin,
        })),
        ...(originAddress.trim() ? {
          originAddress: originAddress.trim(),
          ...(originLat !== undefined && originLng !== undefined ? { originLat, originLng } : {}),
        } : {}),
      };
      const result = await routesApi.aiPreview(payload);
      setPreview(result);
      setStep(3);
    } catch (err) {
      setCalcError(err instanceof Error ? err.message : 'Erro ao calcular rota');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleSave = async () => {
    if (!preview) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const data = {
        name: name.trim(),
        vehicleId: vehicleId || undefined,
        driverId: driverId || undefined,
        plannedDate: new Date(plannedDate).toISOString(),
        status: 'planned' as const,
        stops: preview.stops.map((s) => ({
          sequence: s.sequence,
          clientName: s.clientName,
          address: s.address,
          lat: s.lat,
          lng: s.lng,
          plannedArrival: s.plannedArrival,
          priority: s.priority,
          serviceTimeMin: s.serviceTimeMin,
          distanceFromPrevKm: s.distanceFromPrevKm,
          durationFromPrevMin: s.durationFromPrevMin,
        })),
      };
      const route = await routesApi.create(data);
      onSaved(route);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Erro ao salvar rota');
    } finally {
      setIsSaving(false);
    }
  };

  // Build a fake Route object for RouteMapView
  const previewRoute: Route | null = preview
    ? {
        id: 'preview',
        name,
        vehicleId: vehicleId || null,
        driverId: driverId || null,
        plannedDate: new Date(plannedDate).toISOString(),
        status: 'planned',
        notes: null,
        optimizedAt: null,
        totalDistanceKm: preview.totalDistanceKm,
        totalDurationMin: preview.totalDurationMin,
        shareToken: null,
        shareExpiresAt: null,
        createdById: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        vehicle: null,
        driver: null,
        stops: preview.stops.map((s) => previewStopToRouteStop(s, 'preview')),
      }
    : null;

  const STEP_LABELS = ['Configuração', 'Paradas', 'Preview IA'];

  return createPortal(
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900">Rota Inteligente IA</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-0 px-6 py-3 border-b border-gray-100 shrink-0">
          {STEP_LABELS.map((label, i) => {
            const stepNum = (i + 1) as 1 | 2 | 3;
            const isActive = step === stepNum;
            const isDone = step > stepNum;
            return (
              <React.Fragment key={label}>
                <div className="flex items-center gap-2">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors
                      ${isActive ? 'bg-blue-600 text-white' : isDone ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'}`}
                  >
                    {isDone ? '✓' : stepNum}
                  </div>
                  <span
                    className={`text-sm font-medium ${isActive ? 'text-blue-600' : isDone ? 'text-green-600' : 'text-gray-400'}`}
                  >
                    {label}
                  </span>
                </div>
                {i < STEP_LABELS.length - 1 && (
                  <div className={`flex-1 h-px mx-3 ${isDone ? 'bg-green-400' : 'bg-gray-200'}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* ─── STEP 1 ─── */}
          {step === 1 && (
            <>
              <div>
                <label className={labelClass}>Nome da rota *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Entrega Centro — Terça"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Veículo</label>
                  <select
                    value={vehicleId}
                    onChange={(e) => setVehicleId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Não atribuído</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.plate} — {v.brand} {v.model}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Motorista</label>
                  <select
                    value={driverId}
                    onChange={(e) => setDriverId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Não atribuído</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelClass}>Data e horário de início *</label>
                <input
                  type="datetime-local"
                  value={plannedDate}
                  onChange={(e) => setPlannedDate(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Endereço de partida (opcional)</label>
                <div className="relative">
                  <input
                    type="text"
                    value={originAddress}
                    onChange={(e) => { setOriginAddress(e.target.value); setOriginLat(undefined); setOriginLng(undefined); setOriginGeoStatus(undefined); }}
                    onBlur={geocodeOrigin}
                    placeholder="Ex: Av. Darcy Vargas, 654 - Chapada, Manaus"
                    className={inputClass}
                  />
                  {geocodingOrigin && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                    </div>
                  )}
                  {!geocodingOrigin && originGeoStatus === 'pin' && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2" title="Coordenadas extraídas">
                      <MapPin className="w-4 h-4 text-blue-500" />
                    </div>
                  )}
                  {!geocodingOrigin && originGeoStatus === 'found' && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2" title="Endereço encontrado">
                      <MapPin className="w-4 h-4 text-green-500" />
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-400 mt-1">O tempo de viagem até a primeira parada será incluído no ETA.</p>
              </div>
            </>
          )}

          {/* ─── STEP 2 ─── */}
          {step === 2 && (
            <>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-gray-700">
                  Paradas ({stops.length})
                </span>
                <button
                  type="button"
                  onClick={addStop}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar parada
                </button>
              </div>

              <div className="space-y-3">
                {stops.map((stop, idx) => (
                  <div key={stop.id} className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Parada {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeStop(idx)}
                        disabled={stops.length === 1}
                        className="text-gray-400 hover:text-red-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div>
                      <label className={labelClass}>Cliente *</label>
                      <input
                        type="text"
                        value={stop.clientName}
                        onChange={(e) => updateStop(idx, 'clientName', e.target.value)}
                        placeholder="Nome do cliente"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Endereço *</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={stop.address}
                          onChange={(e) => {
                            updateStop(idx, 'address', e.target.value);
                            setStops((prev) => prev.map((s, i) => i === idx ? { ...s, lat: undefined, lng: undefined, geoStatus: undefined } : s));
                          }}
                          onBlur={() => geocodeStop(idx)}
                          placeholder="Rua, número, cidade"
                          className={inputClass}
                        />
                        {geocodingIdx === idx && (
                          <div className="absolute right-3 top-1/2 -translate-y-1/2">
                            <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                          </div>
                        )}
                        {geocodingIdx !== idx && stop.geoStatus === 'pin' && (
                          <div className="absolute right-3 top-1/2 -translate-y-1/2" title="Coordenadas extraídas">
                            <MapPin className="w-4 h-4 text-blue-500" />
                          </div>
                        )}
                        {geocodingIdx !== idx && stop.geoStatus === 'found' && (
                          <div className="absolute right-3 top-1/2 -translate-y-1/2" title="Endereço encontrado">
                            <MapPin className="w-4 h-4 text-green-500" />
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Cole o link do Google Maps para precisão máxima.</p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <label className={labelClass}>Tempo (min)</label>
                        <input
                          type="number"
                          value={stop.serviceTimeMin}
                          min={1}
                          onChange={(e) =>
                            updateStop(idx, 'serviceTimeMin', Math.max(1, parseInt(e.target.value) || 10))
                          }
                          className={inputClass}
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-5">
                        <button
                          type="button"
                          onClick={() => updateStop(idx, 'priority', !stop.priority)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors
                            ${stop.priority
                              ? 'bg-amber-50 border-amber-300 text-amber-700'
                              : 'bg-white border-gray-300 text-gray-500 hover:border-amber-300'
                            }`}
                        >
                          <Zap className={`w-3.5 h-3.5 ${stop.priority ? 'text-amber-500' : 'text-gray-400'}`} />
                          Prioritário
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {calcError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {calcError}
                </div>
              )}
            </>
          )}

          {/* ─── STEP 3 ─── */}
          {step === 3 && preview && previewRoute && (
            <>
              <RouteMapView
                route={previewRoute}
                height="260px"
                geometry={preview.routeGeometry}
                legGeometries={preview.legGeometries}
                origin={preview.origin ? { lat: preview.origin.lat, lng: preview.origin.lng, address: preview.origin.address } : undefined}
              />

              {/* Totals */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-blue-50 border border-blue-100 px-4 py-3 text-center">
                  <div className="text-xs text-blue-500 font-medium uppercase tracking-wide">Distância total</div>
                  <div className="text-xl font-bold text-blue-700 mt-1">
                    {preview.totalDistanceKm.toFixed(1)} km
                  </div>
                </div>
                <div className="rounded-xl bg-green-50 border border-green-100 px-4 py-3 text-center">
                  <div className="text-xs text-green-500 font-medium uppercase tracking-wide">Duração total</div>
                  <div className="text-xl font-bold text-green-700 mt-1">
                    {preview.totalDurationMin >= 60
                      ? `${Math.floor(preview.totalDurationMin / 60)}h${String(preview.totalDurationMin % 60).padStart(2, '0')}min`
                      : `${preview.totalDurationMin} min`}
                  </div>
                </div>
              </div>

              {/* Stops list */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-gray-700">Ordem otimizada</h3>
                {preview.origin && (
                  <div className="flex items-start gap-3 border border-green-200 rounded-xl px-4 py-3 bg-green-50">
                    <div className="w-7 h-7 rounded-full bg-green-600 flex items-center justify-center text-white text-xs font-bold shrink-0 mt-0.5">
                      P
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium text-green-800">Partida</span>
                      <div className="text-xs text-green-700 mt-0.5 truncate">{preview.origin.address}</div>
                    </div>
                  </div>
                )}
                {preview.stops.map((s) => (
                  <div
                    key={s.sequence}
                    className="flex items-start gap-3 border border-gray-200 rounded-xl px-4 py-3 bg-white"
                  >
                    <div className="w-7 h-7 rounded-full bg-gray-600 flex items-center justify-center text-white text-xs font-bold shrink-0 mt-0.5">
                      {s.sequence}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-gray-900">{s.clientName}</span>
                        {s.priority && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-semibold">
                            <Zap className="w-3 h-3" /> Prioritário
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5 truncate">{s.address}</div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                        <span>ETA: <span className="font-medium text-gray-700">{formatETA(s.plannedArrival)}</span></span>
                        <span>
                          Dist:{' '}
                          <span className="font-medium text-gray-700">
                            {s.distanceFromPrevKm !== null ? `${s.distanceFromPrevKm.toFixed(1)} km` : '—'}
                          </span>
                        </span>
                        <span>
                          Tempo:{' '}
                          <span className="font-medium text-gray-700">
                            {s.durationFromPrevMin !== null ? `${s.durationFromPrevMin} min` : '—'}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {saveError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {saveError}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 shrink-0">
          {/* Left button */}
          <div>
            {step === 1 && (
              <button
                type="button"
                onClick={onClose}
                className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                Cancelar
              </button>
            )}
            {step === 2 && (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Voltar
              </button>
            )}
            {step === 3 && (
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 transition-colors disabled:opacity-50"
              >
                <ChevronLeft className="w-4 h-4" /> Voltar e ajustar
              </button>
            )}
          </div>

          {/* Right button */}
          <div>
            {step === 1 && (
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={!canGoNext1}
                className="px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Próximo
              </button>
            )}
            {step === 2 && (
              <button
                type="button"
                onClick={handleCalculate}
                disabled={!canCalculate || isCalculating}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isCalculating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Calculando...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" /> Calcular rota IA
                  </>
                )}
              </button>
            )}
            {step === 3 && (
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Salvando...
                  </>
                ) : (
                  'Confirmar e salvar'
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
