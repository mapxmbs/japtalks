import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import Map, { Marker, Popup, NavigationControl } from 'react-map-gl/mapbox';
import type { MapRef } from 'react-map-gl/mapbox';
import { Globe, Maximize2, RefreshCw } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens, getToken, apiUrl } from '@japhub/shared';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN as string;

/** Limites da América do Sul: impede pan fora da região */
const SOUTH_AMERICA_BOUNDS: [[number, number], [number, number]] = [
  [-82, -55], // [swLng, swLat]
  [-35, 12],  // [neLng, neLat]
];

const MARKER_COLORS = ['#22c55e', '#3b82f6', '#eab308'] as const;

/** Formato esperado após mapear a API */
interface VehicleLocation {
  vehicleId: string;
  plate: string;
  model?: string;
  latitude: number;
  longitude: number;
  speed?: number;
  updatedAt?: string;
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

export const FleetMapPreview: React.FC = () => {
  const [locations, setLocations] = useState<VehicleLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const mapRef = useRef<MapRef>(null);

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
    const interval = setInterval(load, 120_000);
    return () => clearInterval(interval);
  }, [load]);

  // Fit bounds when locations change
  useEffect(() => {
    if (locations.length === 0 || !mapRef.current) return;

    const lats = locations.map((l) => l.latitude);
    const lngs = locations.map((l) => l.longitude);

    if (locations.length === 1) {
      mapRef.current.flyTo({
        center: [lngs[0], lats[0]],
        zoom: 14,
        duration: 500,
      });
    } else {
      mapRef.current.fitBounds(
        [
          [Math.min(...lngs), Math.min(...lats)],
          [Math.max(...lngs), Math.max(...lats)],
        ],
        { padding: 24, maxZoom: 14, duration: 500 }
      );
    }
  }, [locations]);

  const center = useMemo(() => {
    if (locations.length === 0) return { longitude: -47.93, latitude: -15.78 };
    if (locations.length === 1)
      return { longitude: locations[0].longitude, latitude: locations[0].latitude };
    const minLat = Math.min(...locations.map((l) => l.latitude));
    const maxLat = Math.max(...locations.map((l) => l.latitude));
    const minLng = Math.min(...locations.map((l) => l.longitude));
    const maxLng = Math.max(...locations.map((l) => l.longitude));
    return { longitude: (minLng + maxLng) / 2, latitude: (minLat + maxLat) / 2 };
  }, [locations]);

  const zoom = useMemo(() => {
    if (locations.length === 0) return 4;
    if (locations.length === 1) return 14;
    return 10;
  }, [locations]);

  const hoveredLoc = hoveredId ? locations.find((l) => l.vehicleId === hoveredId) : null;

  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden" style={{ isolation: 'isolate', position: 'relative', zIndex: 0 }}>
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center bg-white relative z-10">
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5 text-gray-500" />
          <h3 className={clsx(DesignTokens.typography.sectionTitle, 'text-gray-900')}>Visão Geral da Frota</h3>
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
            className={clsx(
              DesignTokens.typography.label,
              'inline-flex items-center gap-1.5 text-gray-700 hover:underline',
            )}
          >
            <Maximize2 className="w-4 h-4" />
            Expandir Mapa
          </Link>
        </div>
      </div>

      {/* Map */}
      <div className="h-64 w-full relative overflow-hidden" style={{ minHeight: 256, isolation: 'isolate', position: 'relative', zIndex: 0 }}>
        <Map
          ref={mapRef}
          mapboxAccessToken={MAPBOX_TOKEN}
          initialViewState={{
            longitude: center.longitude,
            latitude: center.latitude,
            zoom: zoom,
          }}
          style={{ height: 256, width: '100%' }}
          mapStyle="mapbox://styles/mapbox/streets-v12"
          scrollZoom={false}
          maxBounds={SOUTH_AMERICA_BOUNDS}
          minZoom={3}
          attributionControl={false}
        >
          {locations.map((loc, index) => (
            <Marker
              key={loc.vehicleId}
              longitude={loc.longitude}
              latitude={loc.latitude}
              anchor="center"
            >
              <div
                style={{
                  width: 16,
                  height: 16,
                  background: MARKER_COLORS[index % MARKER_COLORS.length],
                  border: '2px solid white',
                  borderRadius: '50%',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                  cursor: 'pointer',
                }}
                onMouseEnter={() => setHoveredId(loc.vehicleId)}
                onMouseLeave={() => setHoveredId(null)}
              />
            </Marker>
          ))}

          {hoveredLoc && (
            <Popup
              longitude={hoveredLoc.longitude}
              latitude={hoveredLoc.latitude}
              anchor="bottom"
              offset={12}
              closeButton={false}
              closeOnClick={false}
            >
              <span className={clsx(DesignTokens.typography.label, 'text-gray-900')}>
                {hoveredLoc.plate || `Veículo`}
              </span>
            </Popup>
          )}
        </Map>

        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-b-xl">
            <div className={clsx('animate-pulse text-gray-500', DesignTokens.typography.bodySmall)}>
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
        <div
          className={clsx(
            DesignTokens.typography.bodySmall,
            'absolute bottom-3 left-3 z-[1000] rounded bg-white/90 px-2 py-1 text-gray-500 shadow backdrop-blur-sm',
          )}
        >
          {loading ? '...' : `${locations.length} veículos rastreados`}
        </div>
      </div>
    </div>
  );
};
