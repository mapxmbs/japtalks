import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Route, RouteStop, RouteVehiclePosition } from '@/types/vehicle';

// Fix default icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const BRAZIL_CENTER: [number, number] = [-15.0, -53.0];

const stopStatusColor = (status: RouteStop['status']): string => {
  if (status === 'completed') return '#16a34a';
  if (status === 'skipped') return '#dc2626';
  return '#6b7280';
};

const createStopIcon = (sequence: number, status: RouteStop['status']) => {
  const color = stopStatusColor(status);
  return L.divIcon({
    className: '',
    html: `<div style="
      width:28px;height:28px;
      background:${color};
      border:2px solid white;
      border-radius:50%;
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 2px 6px rgba(0,0,0,0.35);
      color:white;font-size:11px;font-weight:700;font-family:sans-serif;
    ">${sequence}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
};

const createVehicleIcon = () =>
  L.divIcon({
    className: '',
    html: `<div style="
      width:32px;height:32px;
      background:#1d4ed8;
      border:2px solid white;
      border-radius:50%;
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 2px 8px rgba(0,0,0,0.4);
    ">
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <rect x="1" y="3" width="15" height="13"/>
        <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/>
        <circle cx="5.5" cy="18.5" r="2.5"/>
        <circle cx="18.5" cy="18.5" r="2.5"/>
      </svg>
    </div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });

// Fit map to bounds when stops change
function FitBounds({ positions }: { positions: [number, number][] }) {
  const map = useMap();
  const fittedRef = useRef(false);

  useEffect(() => {
    if (positions.length > 0 && !fittedRef.current) {
      fittedRef.current = true;
      if (positions.length === 1) {
        map.setView(positions[0]!, 13);
      } else {
        map.fitBounds(positions, { padding: [40, 40] });
      }
    }
  }, [positions, map]);

  return null;
}

const createOriginIcon = () =>
  L.divIcon({
    className: '',
    html: `<div style="
      width:28px;height:28px;
      background:#16a34a;
      border:2px solid white;
      border-radius:50%;
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 2px 6px rgba(0,0,0,0.35);
      color:white;font-size:10px;font-weight:700;font-family:sans-serif;
    ">P</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });

interface RouteMapViewProps {
  route: Route;
  vehiclePosition?: RouteVehiclePosition | null;
  onStopClick?: (stop: RouteStop) => void;
  height?: string;
  geometry?: [number, number][];
  origin?: { lat: number; lng: number; address?: string };
}

export function RouteMapView({ route, vehiclePosition, onStopClick, height = '380px', geometry, origin }: RouteMapViewProps) {
  const stopsWithCoords = route.stops.filter(
    (s) => s.lat !== null && s.lat !== undefined && s.lng !== null && s.lng !== undefined
  );

  const fullGoogleMapsUrl = stopsWithCoords.length > 0
    ? `https://www.google.com/maps/dir/${stopsWithCoords.map(s => `${s.lat},${s.lng}`).join('/')}`
    : null;

  const fullWazeUrl = (() => {
    if (stopsWithCoords.length === 0) return null;
    if (stopsWithCoords.length === 1)
      return `https://waze.com/ul?ll=${stopsWithCoords[0]!.lat},${stopsWithCoords[0]!.lng}&navigate=yes`;
    const first = stopsWithCoords[0]!;
    const last = stopsWithCoords[stopsWithCoords.length - 1]!;
    const vias = stopsWithCoords.slice(1, -1).map(s => `via=ll.${s.lat},${s.lng}`).join('&');
    const base = `https://www.waze.com/livemap/directions?from=ll.${first.lat},${first.lng}`;
    return vias ? `${base}&${vias}&to=ll.${last.lat},${last.lng}` : `${base}&to=ll.${last.lat},${last.lng}`;
  })();

  const positions: [number, number][] = stopsWithCoords.map((s) => [s.lat as number, s.lng as number]);

  if (origin) {
    positions.unshift([origin.lat, origin.lng]);
  }

  if (vehiclePosition) {
    positions.push([vehiclePosition.lat, vehiclePosition.lng]);
  }

  const hasCoords = stopsWithCoords.length > 0;
  const center: [number, number] = hasCoords ? positions[0]! : BRAZIL_CENTER;

  return (
    <div style={{ height, width: '100%', borderRadius: 8, overflow: 'hidden' }}>
      <MapContainer
        center={center}
        zoom={hasCoords ? 12 : 5}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        {hasCoords && positions.length > 1 && geometry && geometry.length > 1 ? (
          <Polyline
            positions={geometry}
            color="#3b82f6"
            weight={4}
            opacity={0.85}
          />
        ) : hasCoords && positions.length > 1 ? (
          <Polyline
            positions={stopsWithCoords.map((s) => [s.lat as number, s.lng as number])}
            color="#3b82f6"
            weight={3}
            dashArray="8, 6"
            opacity={0.8}
          />
        ) : null}

        {stopsWithCoords.map((stop) => (
          <Marker
            key={stop.id}
            position={[stop.lat as number, stop.lng as number]}
            icon={createStopIcon(stop.sequence, stop.status)}
            eventHandlers={onStopClick ? { click: () => onStopClick(stop) } : {}}
          >
            <Popup>
              <div style={{ minWidth: 160 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>
                  {stop.sequence}. {stop.clientName}
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 8 }}>{stop.address}</div>
                {fullWazeUrl && (
                  <a
                    href={fullWazeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-block',
                      padding: '4px 10px',
                      background: '#06c167',
                      color: 'white',
                      borderRadius: 4,
                      fontSize: 12,
                      textDecoration: 'none',
                      marginRight: 4,
                    }}
                  >
                    Waze
                  </a>
                )}
                {fullGoogleMapsUrl && (
                  <a
                    href={fullGoogleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-block',
                      padding: '4px 10px',
                      background: '#4285f4',
                      color: 'white',
                      borderRadius: 4,
                      fontSize: 12,
                      textDecoration: 'none',
                    }}
                  >
                    Maps
                  </a>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {origin && (
          <Marker
            position={[origin.lat, origin.lng]}
            icon={createOriginIcon()}
          >
            <Popup>
              <div style={{ fontSize: 12 }}>
                <div style={{ fontWeight: 600 }}>Ponto de partida</div>
                {origin.address && (
                  <div style={{ color: '#6b7280', marginTop: 2 }}>{origin.address}</div>
                )}
              </div>
            </Popup>
          </Marker>
        )}

        {vehiclePosition && (
          <Marker
            position={[vehiclePosition.lat, vehiclePosition.lng]}
            icon={createVehicleIcon()}
          >
            <Popup>
              <div style={{ fontSize: 12 }}>
                <div style={{ fontWeight: 600 }}>Veículo em rota</div>
                <div style={{ color: '#6b7280' }}>
                  {new Date(vehiclePosition.timestamp).toLocaleTimeString('pt-BR')}
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        <FitBounds positions={positions} />
      </MapContainer>
    </div>
  );
}
