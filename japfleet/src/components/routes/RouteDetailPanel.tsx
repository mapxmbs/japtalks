import React, { useState, useEffect } from 'react';
import { X, Truck, User, MapPin, Clock, CheckCircle, Circle, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { Route, RouteStop, RouteVehiclePosition } from '@/types/vehicle';
import { format } from 'date-fns';
import { RouteMapView } from './RouteMapView';
import { RouteNavigationBar } from './RouteNavigationBar';
import { routesApi } from '@/services/vehicleApi';

interface RouteDetailPanelProps {
  route: Route | null;
  onClose: () => void;
  onRouteUpdate?: (updated: Route) => void;
  vehiclePosition?: RouteVehiclePosition | null;
  canManage?: boolean;
}

const ROUTE_STATUS_MAP = {
  planned: { label: 'Planejada', bg: 'bg-gray-100', text: 'text-gray-700' },
  in_progress: { label: 'Em andamento', bg: 'bg-blue-100', text: 'text-blue-700' },
  completed: { label: 'Concluída', bg: 'bg-green-100', text: 'text-green-700' },
  cancelled: { label: 'Cancelada', bg: 'bg-red-100', text: 'text-red-700' },
};

const STOP_STATUS_MAP = {
  pending: { icon: Circle, color: 'text-gray-400', label: 'Pendente' },
  completed: { icon: CheckCircle, color: 'text-green-600', label: 'Concluída' },
  skipped: { icon: XCircle, color: 'text-red-400', label: 'Pulada' },
};

const StopItem: React.FC<{ stop: RouteStop; index: number; fullGoogleMapsUrl?: string | null }> = ({ stop, index, fullGoogleMapsUrl }) => {
  const statusConfig = STOP_STATUS_MAP[stop.status] ?? STOP_STATUS_MAP.pending;
  const StatusIcon = statusConfig.icon;

  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center shrink-0">
        <div className="w-7 h-7 rounded-full bg-gray-800 text-white text-xs font-bold flex items-center justify-center">
          {index + 1}
        </div>
        <div className="flex-1 w-px bg-gray-200 my-1" />
      </div>
      <div className="flex-1 pb-4 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{stop.clientName}</p>
            <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">{stop.address}</span>
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <StatusIcon className={`w-4 h-4 ${statusConfig.color}`} />
            <span className={`text-xs font-medium ${statusConfig.color}`}>{statusConfig.label}</span>
          </div>
        </div>
        {(stop.plannedArrival || stop.actualArrival) && (
          <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
            {stop.plannedArrival && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Previsto: {format(new Date(stop.plannedArrival), 'HH:mm')}
              </span>
            )}
            {stop.actualArrival && (
              <span className="flex items-center gap-1 text-green-700">
                <CheckCircle className="w-3 h-3" />
                Real: {format(new Date(stop.actualArrival), 'HH:mm')}
              </span>
            )}
          </div>
        )}
        {/* Navigation links */}
        {(stop.wazeUrl || fullGoogleMapsUrl) && (
          <div className="flex items-center gap-2 mt-1.5">
            {stop.wazeUrl && (
              <a href={stop.wazeUrl} target="_blank" rel="noopener noreferrer"
                className="text-xs px-2 py-0.5 rounded bg-green-100 text-green-800 font-medium hover:bg-green-200">
                Waze
              </a>
            )}
            {fullGoogleMapsUrl && (
              <a href={fullGoogleMapsUrl} target="_blank" rel="noopener noreferrer"
                className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-medium hover:bg-blue-200">
                Maps
              </a>
            )}
          </div>
        )}
        {stop.notes && <p className="text-xs text-gray-400 mt-1 italic">{stop.notes}</p>}
      </div>
    </div>
  );
};

export const RouteDetailPanel: React.FC<RouteDetailPanelProps> = ({
  route,
  onClose,
  onRouteUpdate,
  vehiclePosition,
  canManage = false,
}) => {
  const [mapOpen, setMapOpen] = useState(true);
  const [routeGeometry, setRouteGeometry] = useState<{
    geometry: [number, number][];
    legGeometries: [number, number][][];
  } | null>(null);
  const [geometryLoading, setGeometryLoading] = useState(false);

  useEffect(() => {
    if (!route?.id) return;
    setRouteGeometry(null);
    setGeometryLoading(true);
    routesApi.getGeometry(route.id)
      .then(setRouteGeometry)
      .catch(() => {})
      .finally(() => setGeometryLoading(false));
  }, [route?.id]);

  if (!route) return null;

  const routeStatus = ROUTE_STATUS_MAP[route.status] ?? ROUTE_STATUS_MAP.planned;
  const completedStops = route.stops.filter((s) => s.status === 'completed').length;
  const totalStops = route.stops.length;
  const stopsWithCoords = route.stops.filter((s) => s.lat != null && s.lng != null);

  const fullGoogleMapsUrl = stopsWithCoords.length > 0
    ? `https://www.google.com/maps/dir/${stopsWithCoords.map(s => `${s.lat},${s.lng}`).join('/')}`
    : null;

  const handleRouteUpdate = (updated: Route) => {
    onRouteUpdate?.(updated);
  };

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-full max-w-sm bg-white shadow-2xl flex flex-col border-l border-gray-200">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100 shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-gray-900 truncate">{route.name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${routeStatus.bg} ${routeStatus.text}`}>
                {routeStatus.label}
              </span>
              <span className="text-xs text-gray-500">
                {format(new Date(route.plannedDate), 'dd/MM/yyyy HH:mm')}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1 shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary row */}
        <div className="flex items-center gap-4 mt-3 text-xs text-gray-600">
          <span className="flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" />
            {completedStops}/{totalStops} paradas
          </span>
          {route.vehicle && (
            <span className="flex items-center gap-1">
              <Truck className="w-3.5 h-3.5" />
              {route.vehicle.plate}
            </span>
          )}
          {route.driver && (
            <span className="flex items-center gap-1">
              <User className="w-3.5 h-3.5" />
              {route.driver.name}
            </span>
          )}
        </div>

        {/* Progress bar */}
        {totalStops > 0 && (
          <div className="mt-3">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Progresso</span>
              <span>{Math.round((completedStops / totalStops) * 100)}%</span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full transition-all"
                style={{ width: `${(completedStops / totalStops) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Map section */}
        {stopsWithCoords.length > 0 && (
          <div className="border-b border-gray-100">
            <button
              onClick={() => setMapOpen((v) => !v)}
              className="w-full flex items-center justify-between px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <span>Mapa da rota</span>
              {mapOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {mapOpen && (
              <div className="px-4 pb-3">
                {geometryLoading ? (
                  <div className="flex items-center justify-center bg-gray-50 rounded-lg" style={{ height: '240px' }}>
                    <div className="w-6 h-6 border-2 border-gray-200 border-t-blue-500 rounded-full animate-spin" />
                  </div>
                ) : (
                  <RouteMapView
                    route={route}
                    vehiclePosition={vehiclePosition}
                    height="240px"
                    geometry={routeGeometry?.geometry}
                    legGeometries={routeGeometry?.legGeometries}
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* Navigation bar */}
        <div className="px-5">
          <RouteNavigationBar
            route={route}
            onRouteUpdate={handleRouteUpdate}
            canManage={canManage}
          />
        </div>

        {/* Stops list */}
        <div className="px-5 py-2">
          {route.stops.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">Nenhuma parada cadastrada</p>
          ) : (
            <div>
              {route.stops
                .slice()
                .sort((a, b) => a.sequence - b.sequence)
                .map((stop, idx) => (
                  <StopItem key={stop.id} stop={stop} index={idx} fullGoogleMapsUrl={fullGoogleMapsUrl} />
                ))}
            </div>
          )}
        </div>
      </div>

      {route.notes && (
        <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 shrink-0">
          <p className="text-xs text-gray-500"><span className="font-medium">Obs:</span> {route.notes}</p>
        </div>
      )}
    </div>
  );
};
