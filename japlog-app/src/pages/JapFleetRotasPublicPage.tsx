import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MapPin, Clock, CheckCircle, Circle, XCircle, Truck, User, AlertCircle, Navigation } from 'lucide-react';
import { routesApi } from '@/services/vehicleApi';
import { icons } from '@/config/icons';
import type { Route, RouteStop } from '@/types/vehicle';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const STOP_STATUS = {
  pending: { icon: Circle, colorClass: 'text-zinc-400', label: 'Pendente' },
  completed: { icon: CheckCircle, colorClass: 'text-emerald-600', label: 'Concluída' },
  skipped: { icon: XCircle, colorClass: 'text-red-600', label: 'Pulada' },
};

const ROUTE_STATUS_LABELS: Record<string, string> = {
  planned: 'Planejada',
  in_progress: 'Em andamento',
  completed: 'Concluída',
  cancelled: 'Cancelada',
};

const StopCard: React.FC<{ stop: RouteStop; index: number }> = ({ stop, index }) => {
  const config = STOP_STATUS[stop.status] ?? STOP_STATUS.pending;
  const StatusIcon = config.icon;

  return (
    <div className={`border border-zinc-200 rounded-xl p-3.5 ${
      stop.status === 'completed' ? 'bg-emerald-50' : stop.status === 'skipped' ? 'bg-red-50' : 'bg-white'
    }`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 flex-1 min-w-0">
          <div className="w-7 h-7 rounded-full bg-zinc-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
            {index + 1}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-[15px] text-zinc-900">{stop.clientName}</div>
            <div className="text-[13px] text-zinc-500 mt-0.5 flex items-center gap-1">
              <MapPin size={12} />
              {stop.address}
            </div>
            {stop.plannedArrival && (
              <div className="text-xs text-zinc-400 mt-1 flex items-center gap-1">
                <Clock size={11} />
                Previsto: {format(new Date(stop.plannedArrival), 'HH:mm')}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <StatusIcon size={16} className={config.colorClass} />
          <span className={`text-xs font-medium ${config.colorClass}`}>{config.label}</span>
        </div>
      </div>

      {(stop.wazeUrl || stop.googleMapsUrl) && (
        <div className="flex gap-2 mt-3">
          {stop.wazeUrl && (
            <a
              href={stop.wazeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center py-2 bg-[#06c167] text-white rounded-lg text-sm font-semibold no-underline"
            >
              Navegar com Waze
            </a>
          )}
          {stop.googleMapsUrl && (
            <a
              href={stop.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center py-2 bg-[#4285f4] text-white rounded-lg text-sm font-semibold no-underline"
            >
              Google Maps
            </a>
          )}
        </div>
      )}
    </div>
  );
};

export function JapFleetRotasPublicPage() {
  const { token } = useParams<{ token: string }>();
  const [route, setRoute] = useState<Route | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    routesApi.getPublicRoute(token)
      .then(setRoute)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-100">
        <div className="text-center">
          <img src={icons.logoJaphub} alt="" className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin" />
          <p className="text-sm font-medium text-zinc-500">Carregando...</p>
        </div>
      </div>
    );
  }

  if (error || !route) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-6">
        <div className="text-center max-w-xs">
          <AlertCircle size={40} className="text-red-600 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-zinc-900 mb-2">Link inválido ou expirado</h2>
          <p className="text-sm text-zinc-500">
            {error ?? 'Este link de rota não existe ou já expirou. Solicite um novo link ao responsável pela rota.'}
          </p>
        </div>
      </div>
    );
  }

  const completedStops = route.stops.filter((s) => s.status === 'completed').length;
  const totalStops = route.stops.length;
  const stopsWithCoords = route.stops.filter((s) => s.lat != null && s.lng != null);

  const fullRouteUrl = stopsWithCoords.length >= 2
    ? `https://www.google.com/maps/dir/${stopsWithCoords.map((s) => `${s.lat},${s.lng}`).join('/')}`
    : null;

  return (
    <div className="min-h-screen bg-zinc-100 font-sans">
      {/* Header */}
      <div className="bg-zinc-900 text-white px-5 pt-5 pb-4">
        <div className="max-w-[480px] mx-auto">
          <div className="flex items-center gap-2.5 mb-1">
            <Truck size={20} />
            <span className="text-xs opacity-70 font-medium">JAPLOG — ROTA DO MOTORISTA</span>
          </div>
          <h1 className="text-xl font-bold my-1">{route.name}</h1>
          <div className="flex flex-wrap gap-3 mt-2 text-[13px] opacity-80">
            <span className="flex items-center gap-1.5">
              <Clock size={13} />
              {format(new Date(route.plannedDate), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
            </span>
            <span>{ROUTE_STATUS_LABELS[route.status] ?? route.status}</span>
            {route.driver && (
              <span className="flex items-center gap-1.5">
                <User size={13} />
                {route.driver.name}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-[480px] mx-auto px-4 pt-4 pb-8">
        {/* Progress */}
        {totalStops > 0 && (
          <div className="bg-white rounded-xl p-3.5 mb-3 shadow-card border-0">
            <div className="flex justify-between text-[13px] mb-2 text-zinc-700 font-medium">
              <span>{completedStops} de {totalStops} paradas concluídas</span>
              <span>{Math.round((completedStops / totalStops) * 100)}%</span>
            </div>
            <div className="h-1.5 bg-zinc-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                style={{ width: `${(completedStops / totalStops) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Distance info */}
        {route.totalDistanceKm != null && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl px-3.5 py-2.5 mb-3 flex items-center gap-2">
            <Navigation size={16} className="text-blue-500" />
            <span className="text-sm text-blue-700 font-medium">
              {Number(route.totalDistanceKm).toFixed(1)} km · {route.totalDurationMin} min estimados
            </span>
          </div>
        )}

        {/* Open full route */}
        {fullRouteUrl && (
          <a
            href={fullRouteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-3 bg-[#4285f4] text-white rounded-xl text-[15px] font-semibold no-underline mb-4"
          >
            <Navigation size={17} />
            Abrir rota completa no Google Maps
          </a>
        )}

        {/* Stops */}
        <h2 className="text-sm font-semibold text-zinc-700 mb-2">
          Paradas ({totalStops})
        </h2>
        <div className="flex flex-col gap-2.5">
          {route.stops
            .slice()
            .sort((a, b) => a.sequence - b.sequence)
            .map((stop, idx) => (
              <StopCard key={stop.id} stop={stop} index={idx} />
            ))}
        </div>

        {route.notes && (
          <div className="mt-4 px-3.5 py-3 bg-amber-50 border border-amber-200 rounded-xl">
            <span className="text-[13px] text-amber-800 font-medium">Obs: </span>
            <span className="text-[13px] text-amber-900">{route.notes}</span>
          </div>
        )}
      </div>
    </div>
  );
}
