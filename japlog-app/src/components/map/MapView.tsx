import React, { useMemo, useEffect, useRef, useState, useCallback } from 'react';
import 'mapbox-gl/dist/mapbox-gl.css';
import Map, { Marker, Popup, Source, Layer } from 'react-map-gl/mapbox';
import type { MapRef } from 'react-map-gl/mapbox';
import type { LineLayerSpecification } from 'mapbox-gl';
import { Vehicle } from '@/types/vehicle';
import { LocationItem } from './MapVehicleCard';
import { Truck, Maximize2, Minimize2, Navigation } from 'lucide-react';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN as string;

/** Limites da América do Sul: impede pan fora da região (Brasil/continente) */
const SOUTH_AMERICA_BOUNDS: [[number, number], [number, number]] = [
  [-82, -55], // [swLng, swLat]
  [-35, 12],  // [neLng, neLat]
];

const trafficLayerStyle: Omit<LineLayerSpecification, 'source'> = {
  id: 'traffic-layer',
  type: 'line',
  'source-layer': 'traffic',
  paint: {
    'line-color': [
      'match',
      ['get', 'congestion'],
      'low', '#16a34a',
      'moderate', '#eab308',
      'heavy', '#ef4444',
      'severe', '#7f1d1d',
      '#71717a',
    ],
    'line-width': 2,
  },
};

interface MapViewProps {
  vehicles: Vehicle[];
  locations: Map<string, LocationItem>;
  selectedVehicleId: string | null;
  onSelectVehicle: (id: string | null) => void;
}

const TruckIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="white"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
    <path d="M15 18H9" />
    <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
    <circle cx="17" cy="18" r="2" />
    <circle cx="7" cy="18" r="2" />
  </svg>
);

export const MapView: React.FC<MapViewProps> = ({
  vehicles,
  locations,
  selectedVehicleId,
  onSelectVehicle,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapRef>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTraffic, setShowTraffic] = useState(false);
  const [popupVehicleId, setPopupVehicleId] = useState<string | null>(null);
  const prevSelected = useRef<string | null>(null);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handler = () => {
      setIsFullscreen(!!document.fullscreenElement);
      // Mapbox needs resize after fullscreen change
      setTimeout(() => mapRef.current?.resize(), 100);
    };
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  // FlyTo selected vehicle
  useEffect(() => {
    if (selectedVehicleId && selectedVehicleId !== prevSelected.current) {
      const loc = locations.get(selectedVehicleId);
      if (loc && mapRef.current) {
        mapRef.current.flyTo({
          center: [Number(loc.lng), Number(loc.lat)],
          zoom: 14,
          duration: 1000,
        });
      }
    }
    prevSelected.current = selectedVehicleId;
  }, [selectedVehicleId, locations]);

  const vehiclesWithLocation = useMemo(
    () => vehicles.filter((v) => locations.has(v.id)),
    [vehicles, locations]
  );

  const statusCounts = useMemo(() => {
    const active = vehicles.filter((v) => v.status === 'active').length;
    const inactive = vehicles.filter((v) => v.status === 'inactive').length;
    const maintenance = vehicles.filter((v) => v.status === 'maintenance').length;
    return { active, inactive, maintenance };
  }, [vehicles]);

  // Center on Brazil by default, or on the first vehicle with location
  const initialView = useMemo(() => {
    if (vehiclesWithLocation.length > 0) {
      const first = locations.get(vehiclesWithLocation[0].id);
      if (first) return { longitude: Number(first.lng), latitude: Number(first.lat) };
    }
    return { longitude: -47.93, latitude: -15.78 }; // Brasília
  }, [vehiclesWithLocation, locations]);

  // Get popup vehicle data
  const popupVehicle = popupVehicleId ? vehicles.find((v) => v.id === popupVehicleId) : null;
  const popupLoc = popupVehicleId ? locations.get(popupVehicleId) : null;

  return (
    <div ref={containerRef} className="flex-1 relative overflow-hidden">
      {vehiclesWithLocation.length === 0 ? (
        /* Empty state */
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-200">
          <div className="text-center bg-white/80 p-8 rounded-xl">
            <Truck className="w-12 h-12 text-zinc-400 mx-auto mb-3" />
            <p className="text-zinc-600 font-medium">Nenhuma localização registrada</p>
            <p className="text-sm text-zinc-400 mt-1">
              As posições dos veículos serão exibidas após a integração com a Rastron.
            </p>
          </div>
        </div>
      ) : (
        <Map
          ref={mapRef}
          mapboxAccessToken={MAPBOX_TOKEN}
          initialViewState={{
            longitude: initialView.longitude,
            latitude: initialView.latitude,
            zoom: vehiclesWithLocation.length > 1 ? 5 : 12,
          }}
          style={{ width: '100%', height: '100%', minHeight: '100%' }}
          mapStyle="mapbox://styles/mapbox/streets-v12"
          minZoom={3}
          maxBounds={SOUTH_AMERICA_BOUNDS}
          onClick={() => setPopupVehicleId(null)}
        >
          {/* Traffic layer */}
          {showTraffic && (
            <Source id="mapbox-traffic" type="vector" url="mapbox://mapbox.mapbox-traffic-v1">
              <Layer {...trafficLayerStyle} />
            </Source>
          )}

          {vehiclesWithLocation.map((vehicle) => {
            const loc = locations.get(vehicle.id)!;
            const isSelected = vehicle.id === selectedVehicleId;
            const color =
              vehicle.status === 'active'
                ? isSelected ? '#16a34a' : '#3f3f46'
                : vehicle.status === 'maintenance'
                ? '#eab308'
                : '#a1a1aa';
            const size = isSelected ? 36 : 28;

            return (
              <Marker
                key={vehicle.id}
                longitude={Number(loc.lng)}
                latitude={Number(loc.lat)}
                anchor="center"
              >
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    const newId = isSelected ? null : vehicle.id;
                    onSelectVehicle(newId);
                    setPopupVehicleId(newId);
                  }}
                  style={{
                    width: size,
                    height: size,
                    background: color,
                    border: '2px solid white',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                    cursor: 'pointer',
                    animation: isSelected ? 'pulse 1.5s infinite' : 'none',
                  }}
                >
                  <TruckIcon size={isSelected ? 18 : 14} />
                </div>
              </Marker>
            );
          })}

          {/* Popup for selected vehicle */}
          {popupVehicle && popupLoc && (
            <Popup
              longitude={Number(popupLoc.lng)}
              latitude={Number(popupLoc.lat)}
              anchor="bottom"
              offset={20}
              closeButton={true}
              closeOnClick={false}
              onClose={() => setPopupVehicleId(null)}
            >
              <div className="min-w-[200px]">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-sm text-zinc-900">{popupVehicle.plate}</h3>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                      popupVehicle.status === 'active'
                        ? 'bg-green-100 text-green-700'
                        : popupVehicle.status === 'maintenance'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-yellow-100 text-yellow-700'
                    }`}
                  >
                    {popupVehicle.status === 'active'
                      ? 'Ativo'
                      : popupVehicle.status === 'maintenance'
                      ? 'Manutenção'
                      : 'Parado'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-zinc-500">Veículo</div>
                    <div className="font-semibold text-zinc-900">
                      {popupVehicle.brand} {popupVehicle.model}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500">Quilometragem</div>
                    <div className="font-semibold text-zinc-900">
                      {popupVehicle.currentMileage.toLocaleString('pt-BR')} km
                    </div>
                  </div>
                </div>
                <div className="text-xs border-t border-zinc-100 pt-2 mt-2">
                  <div className="text-zinc-500 mb-0.5">Coordenadas:</div>
                  <div className="font-medium text-zinc-900">
                    {Number(popupLoc.lat).toFixed(5)}, {Number(popupLoc.lng).toFixed(5)}
                  </div>
                </div>
              </div>
            </Popup>
          )}
        </Map>
      )}

      {/* Fullscreen toggle */}
      <div className="absolute bottom-14 right-4 z-[1000] flex shrink-0">
        <button
          type="button"
          onClick={toggleFullscreen}
          className="flex items-center justify-center w-11 h-11 min-w-[2.75rem] min-h-[2.75rem] p-2.5 rounded-lg bg-white shadow-card border border-zinc-200 text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 transition-colors overflow-visible"
          title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
        >
          {isFullscreen ? <Minimize2 className="w-5 h-5 shrink-0" /> : <Maximize2 className="w-5 h-5 shrink-0" />}
        </button>
      </div>

      {/* Status Legend + Traffic toggle (top-right overlay) */}
      <div className="absolute top-4 right-4 z-[1000] bg-white p-3 rounded-lg shadow-card border border-zinc-200 w-48 opacity-90 hover:opacity-100 transition-opacity">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
          Status da Frota
        </h4>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-zinc-900">Em trânsito</span>
            </div>
            <span className="font-semibold">{statusCounts.active}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-yellow-500" />
              <span className="text-zinc-900">Parados</span>
            </div>
            <span className="font-semibold">{statusCounts.inactive}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span className="text-zinc-900">Manutenção</span>
            </div>
            <span className="font-semibold">{statusCounts.maintenance}</span>
          </div>
        </div>

        {/* Traffic toggle */}
        <div className="mt-3 pt-2 border-t border-zinc-100">
          <button
            type="button"
            onClick={() => setShowTraffic((v) => !v)}
            className={`flex items-center gap-2 w-full text-xs px-2 py-1.5 rounded-md transition-colors ${
              showTraffic
                ? 'bg-blue-50 text-blue-700 font-medium'
                : 'text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Trânsito</span>
            <span className={`ml-auto text-[10px] px-1.5 py-0.5 rounded ${
              showTraffic ? 'bg-blue-100 text-blue-600' : 'bg-zinc-100 text-zinc-500'
            }`}>
              {showTraffic ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* Pulse animation for selected markers */}
      <style>{`
        @keyframes pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(22,163,74,0.4); }
          50% { box-shadow: 0 0 0 10px rgba(22,163,74,0); }
        }
      `}</style>
    </div>
  );
};
