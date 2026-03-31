import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MapPin, Clock, CheckCircle, Circle, XCircle, Truck, User, AlertCircle } from 'lucide-react';
import { routesApi } from '@/services/vehicleApi';
import { icons } from '@/config/icons';
import type { Route, RouteStop } from '@/types/vehicle';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const STOP_STATUS = {
  pending: { icon: Circle, color: '#9ca3af', label: 'Pendente' },
  completed: { icon: CheckCircle, color: '#16a34a', label: 'Concluída' },
  skipped: { icon: XCircle, color: '#dc2626', label: 'Pulada' },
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
    <div style={{
      border: '1px solid #e5e7eb', borderRadius: 12, padding: '14px 16px',
      background: stop.status === 'completed' ? '#f0fdf4' : stop.status === 'skipped' ? '#fef2f2' : 'white',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1, minWidth: 0 }}>
          <div style={{
            width: 28, height: 28, borderRadius: '50%', background: '#1f2937',
            color: 'white', fontSize: 12, fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center', shrinkstyle: 0, flexShrink: 0,
          }}>
            {index + 1}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 15, color: '#111827' }}>{stop.clientName}</div>
            <div style={{ fontSize: 13, color: '#6b7280', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
              <MapPin size={12} />
              {stop.address}
            </div>
            {stop.plannedArrival && (
              <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Clock size={11} />
                Previsto: {format(new Date(stop.plannedArrival), 'HH:mm')}
              </div>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <StatusIcon size={16} color={config.color} />
          <span style={{ fontSize: 12, color: config.color, fontWeight: 500 }}>{config.label}</span>
        </div>
      </div>

      {(stop.wazeUrl || stop.googleMapsUrl) && (
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          {stop.wazeUrl && (
            <a
              href={stop.wazeUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                flex: 1, textAlign: 'center',
                padding: '8px 0', background: '#06c167', color: 'white',
                borderRadius: 8, fontSize: 14, fontWeight: 600, textDecoration: 'none',
              }}
            >
              Navegar com Waze
            </a>
          )}
          {stop.googleMapsUrl && (
            <a
              href={stop.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                flex: 1, textAlign: 'center',
                padding: '8px 0', background: '#4285f4', color: 'white',
                borderRadius: 8, fontSize: 14, fontWeight: 600, textDecoration: 'none',
              }}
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
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f4f4f5' }}>
        <div style={{ textAlign: 'center' }}>
          <img src={icons.logoJaphub} alt="" style={{ width: 56, height: 56, margin: '0 auto 16px', opacity: 0.9, animation: 'spin 1s linear infinite' }} />
          <p style={{ fontSize: 14, fontWeight: 500, color: '#71717a' }}>Carregando...</p>
        </div>
      </div>
    );
  }

  if (error || !route) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f9fafb', padding: 24 }}>
        <div style={{ textAlign: 'center', maxWidth: 320 }}>
          <AlertCircle size={40} color="#dc2626" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', marginBottom: 8 }}>Link inválido ou expirado</h2>
          <p style={{ fontSize: 14, color: '#6b7280' }}>
            {error ?? 'Este link de rota não existe ou já expirou. Solicite um novo link ao responsável pela rota.'}
          </p>
        </div>
      </div>
    );
  }

  const completedStops = route.stops.filter((s) => s.status === 'completed').length;
  const totalStops = route.stops.length;
  const stopsWithCoords = route.stops.filter((s) => s.lat != null && s.lng != null);

  // Build full route Google Maps URL
  const fullRouteUrl = stopsWithCoords.length >= 2
    ? `https://www.google.com/maps/dir/${stopsWithCoords.map((s) => `${s.lat},${s.lng}`).join('/')}`
    : null;

  return (
    <div style={{ minHeight: '100vh', background: '#f3f4f6', fontFamily: 'system-ui, sans-serif' }}>
      {/* Header */}
      <div style={{ background: '#1f2937', color: 'white', padding: '20px 20px 16px' }}>
        <div style={{ maxWidth: 480, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <Truck size={20} />
            <span style={{ fontSize: 12, opacity: 0.7, fontWeight: 500 }}>JAPFLEET — ROTA DO MOTORISTA</span>
          </div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: '4px 0' }}>{route.name}</h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8, fontSize: 13, opacity: 0.8 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Clock size={13} />
              {format(new Date(route.plannedDate), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
            </span>
            <span>{ROUTE_STATUS_LABELS[route.status] ?? route.status}</span>
            {route.driver && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <User size={13} />
                {route.driver.name}
              </span>
            )}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 480, margin: '0 auto', padding: '16px 16px 32px' }}>
        {/* Progress */}
        {totalStops > 0 && (
          <div style={{ background: 'white', borderRadius: 12, padding: '14px 16px', marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8, color: '#374151', fontWeight: 500 }}>
              <span>{completedStops} de {totalStops} paradas concluídas</span>
              <span>{Math.round((completedStops / totalStops) * 100)}%</span>
            </div>
            <div style={{ height: 6, background: '#e5e7eb', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{
                height: '100%', background: '#16a34a', borderRadius: 3,
                width: `${(completedStops / totalStops) * 100}%`, transition: 'width 0.3s',
              }} />
            </div>
          </div>
        )}

        {/* Distance info */}
        {route.totalDistanceKm != null && (
          <div style={{
            background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10,
            padding: '10px 14px', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <Navigation size={16} color="#3b82f6" />
            <span style={{ fontSize: 14, color: '#1d4ed8', fontWeight: 500 }}>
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
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              padding: '12px 0', background: '#4285f4', color: 'white',
              borderRadius: 10, fontSize: 15, fontWeight: 600, textDecoration: 'none',
              marginBottom: 16,
            }}
          >
            <Navigation size={17} />
            Abrir rota completa no Google Maps
          </a>
        )}

        {/* Stops */}
        <h2 style={{ fontSize: 14, fontWeight: 600, color: '#374151', marginBottom: 8 }}>
          Paradas ({totalStops})
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {route.stops
            .slice()
            .sort((a, b) => a.sequence - b.sequence)
            .map((stop, idx) => (
              <StopCard key={stop.id} stop={stop} index={idx} />
            ))}
        </div>

        {route.notes && (
          <div style={{ marginTop: 16, padding: '12px 14px', background: '#fef9c3', border: '1px solid #fde68a', borderRadius: 10 }}>
            <span style={{ fontSize: 13, color: '#92400e', fontWeight: 500 }}>Obs: </span>
            <span style={{ fontSize: 13, color: '#78350f' }}>{route.notes}</span>
          </div>
        )}
      </div>
    </div>
  );
}
