import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Globe, Maximize2, RefreshCw } from 'lucide-react';
import { getToken, apiUrl } from '@japhub/shared';

// Estilo para prevenir sobreposição do mapa ao fazer scroll
const mapContainerStyle = `
  .fleet-map-container .leaflet-container {
    position: relative !important;
    z-index: 0 !important;
  }
  .fleet-map-container .leaflet-pane {
    z-index: 1 !important;
  }
  .fleet-map-container .leaflet-top,
  .fleet-map-container .leaflet-bottom {
    z-index: 2 !important;
  }
`;

/** Formato esperado após mapear a API (lat/lng/vehicle da API → latitude/longitude/plate) */
interface VehicleLocation {
  vehicleId: string;
  plate: string;
  model?: string;
  latitude: number;
  longitude: number;
  speed?: number;
  updatedAt?: string;
}

// Fix default marker icons (common bundler issue with Leaflet)
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

/** Limites da América do Sul: impede zoom out e pan fora da região (Brasil/continente) */
const SOUTH_AMERICA_BOUNDS: [[number, number], [number, number]] = [
  [-55, -82], // SW
  [12, -35],  // NE
];

const MARKER_COLORS = ['#22c55e', '#3b82f6', '#eab308'] as const;

function createPreviewMarkerIcon(hexColor: string) {
  const hex = hexColor;
  const size = 16;
  return L.divIcon({
    html: `<div style="
      width:${size}px;height:${size}px;
      background:${hex};
      border:2px solid white;
      border-radius:50%;
      box-shadow:0 2px 4px rgba(0,0,0,0.3);
    "></div>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

/** Mapeia o formato da API (lat, lng, vehicle) para VehicleLocation */
function mapApiToLocations(raw: any[]): VehicleLocation[] {
  return (raw ?? [])
    .map((item: any) => ({
      vehicleId: item.vehicleId ?? item.vehicle?.id ?? '',
      plate: item.vehicle?.plate ?? item.plate ?? '',
      model: item.vehicle?.model,
      latitude: Number(item.lat ?? item.latitude),
      longitude: Number(item.lng ?? item.longitude),
      speed: item.speed != null ? Number(item.speed) : undefined,
      updatedAt: item.recordedAt ?? item.updatedAt,
    }))
    .filter(
      (l: VehicleLocation) =>
        l.vehicleId && !Number.isNaN(l.latitude) && !Number.isNaN(l.longitude)
    );
}

/** Posiciona o mapa automaticamente para exibir todas as localizações */
const FitBounds: React.FC<{ locations: VehicleLocation[] }> = ({ locations }) => {
  const map = useMap();
  useEffect(() => {
    if (locations.length === 0) return;
    const points = locations.map(
      (l) => [l.latitude, l.longitude] as [number, number]
    );
    const bounds =
      points.length === 1
        ? L.latLngBounds(
            [
              [points[0][0] - 0.02, points[0][1] - 0.02],
              [points[0][0] + 0.02, points[0][1] + 0.02],
            ]
          )
        : L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [24, 24], maxZoom: 14 });
  }, [locations, map]);
  return null;
}

export const FleetMapPreview: React.FC = () => {
  const [locations, setLocations] = useState<VehicleLocation[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const token = getToken();
      const res = await fetch(apiUrl.vehicleLocations.latest(), {
        headers: { Authorization: token ? `Bearer ${token}` : '' },
      });
      if (!res.ok) {
        setLocations([]);
        return;
      }
      const json = await res.json();
      setLocations(mapApiToLocations(json.data ?? []));
    } catch {
      setLocations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const interval = setInterval(load, 30_000);
    return () => clearInterval(interval);
  }, [load]);

  const center = useMemo<[number, number]>(() => {
    if (locations.length === 0) return [-15.78, -47.93];
    if (locations.length === 1)
      return [locations[0].latitude, locations[0].longitude];
    const minLat = Math.min(...locations.map((l) => l.latitude));
    const maxLat = Math.max(...locations.map((l) => l.latitude));
    const minLng = Math.min(...locations.map((l) => l.longitude));
    const maxLng = Math.max(...locations.map((l) => l.longitude));
    return [(minLat + maxLat) / 2, (minLng + maxLng) / 2];
  }, [locations]);

  const zoom = useMemo(() => {
    if (locations.length === 0) return 4;
    if (locations.length === 1) return 14;
    return 10;
  }, [locations]);

  return (
    <>
      <style>{mapContainerStyle}</style>
      <div className="bg-white rounded-xl shadow-card border border-gray-200 overflow-hidden fleet-map-container" style={{ isolation: 'isolate', position: 'relative', zIndex: 0 }}>
        {/* Header */}
        <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center bg-white relative z-10">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-gray-500" />
            <h3 className="font-semibold text-gray-900">Visão Geral da Frota</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => load()}
              disabled={loading}
              className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
              title="Atualizar"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <Link
              to="/japfleet/map"
              className="inline-flex items-center gap-1.5 text-sm text-gray-700 font-medium hover:underline"
            >
              <Maximize2 className="w-4 h-4" />
              Expandir Mapa
            </Link>
          </div>
        </div>

        {/* Map */}
        <div className="h-64 w-full relative overflow-hidden" style={{ minHeight: 256, isolation: 'isolate', position: 'relative', zIndex: 0 }}>
        <MapContainer
          center={center}
          zoom={zoom}
          minZoom={3}
          maxBounds={SOUTH_AMERICA_BOUNDS}
          maxBoundsViscosity={1}
          className="h-full w-full rounded-b-xl"
          style={{ height: 256, minHeight: 256, position: 'relative', zIndex: 0 }}
          zoomControl={false}
          scrollWheelZoom={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitBounds locations={locations} />
          {locations.map((loc, index) => (
            <Marker
              key={loc.vehicleId}
              position={[loc.latitude, loc.longitude]}
              icon={createPreviewMarkerIcon(
                MARKER_COLORS[index % MARKER_COLORS.length]
              )}
            >
              <Tooltip permanent={false} direction="top">
                {loc.plate || `Veículo ${index + 1}`}
              </Tooltip>
            </Marker>
          ))}
        </MapContainer>

        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-b-xl">
            <div className="animate-pulse text-gray-500 text-sm">
              Carregando localizações...
            </div>
          </div>
        )}

        {!loading && locations.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none rounded-b-xl">
            <span className="bg-white/90 px-3 py-2 rounded-lg text-gray-600 text-sm shadow">
              Nenhum veículo com localização
            </span>
          </div>
        )}

        {/* Map label */}
        <div className="absolute bottom-3 left-3 z-[1000] bg-white/90 backdrop-blur-sm rounded px-2 py-1 text-xs text-gray-500 shadow">
          {loading ? '...' : `${locations.length} veículos rastreados`}
        </div>
      </div>
      </div>
    </>
  );
};
