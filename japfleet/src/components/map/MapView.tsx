import React, { useMemo, useEffect, useRef, useState, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Vehicle } from '@/types/vehicle';
import { LocationItem } from './MapVehicleCard';
import { Truck, Maximize2, Minimize2 } from 'lucide-react';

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

interface MapViewProps {
  vehicles: Vehicle[];
  locations: Map<string, LocationItem>;
  selectedVehicleId: string | null;
  onSelectVehicle: (id: string | null) => void;
}

const createVehicleIcon = (status: Vehicle['status'], isSelected: boolean) => {
  const color =
    status === 'active'
      ? isSelected ? '#16a34a' : '#374151'
      : status === 'maintenance'
      ? '#eab308'
      : '#9ca3af';

  const size = isSelected ? 36 : 28;

  return L.divIcon({
    html: `<div style="
      width:${size}px;height:${size}px;
      background:${color};
      border:2px solid white;
      border-radius:50%;
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 2px 6px rgba(0,0,0,0.3);
      ${isSelected ? 'animation:pulse 1.5s infinite;' : ''}
    ">
      <svg xmlns="http://www.w3.org/2000/svg" width="${isSelected ? 18 : 14}" height="${isSelected ? 18 : 14}" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
        <path d="M15 18H9"/>
        <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/>
        <circle cx="17" cy="18" r="2"/>
        <circle cx="7" cy="18" r="2"/>
      </svg>
    </div>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
};

/** Component that flies to a selected vehicle */
const FlyToSelected: React.FC<{
  selectedVehicleId: string | null;
  locations: Map<string, LocationItem>;
}> = ({ selectedVehicleId, locations }) => {
  const map = useMap();
  const prevSelected = useRef<string | null>(null);

  useEffect(() => {
    if (selectedVehicleId && selectedVehicleId !== prevSelected.current) {
      const loc = locations.get(selectedVehicleId);
      if (loc) {
        map.flyTo([Number(loc.lat), Number(loc.lng)], 14, { duration: 1 });
      }
    }
    prevSelected.current = selectedVehicleId;
  }, [selectedVehicleId, locations, map]);

  return null;
};

/** Revalidates map size when fullscreen changes (Leaflet needs this to redraw) */
const MapFullscreenResize: React.FC = () => {
  const map = useMap();
  useEffect(() => {
    const handler = () => {
      map.invalidateSize();
    };
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, [map]);
  return null;
};

export const MapView: React.FC<MapViewProps> = ({
  vehicles,
  locations,
  selectedVehicleId,
  onSelectVehicle,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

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
  const center = useMemo<[number, number]>(() => {
    if (vehiclesWithLocation.length > 0) {
      const first = locations.get(vehiclesWithLocation[0].id);
      if (first) return [Number(first.lat), Number(first.lng)];
    }
    return [-15.78, -47.93]; // Brasília
  }, [vehiclesWithLocation, locations]);

  return (
    <div ref={containerRef} className="flex-1 relative overflow-hidden">
      {vehiclesWithLocation.length === 0 ? (
        /* Empty state */
        <div className="absolute inset-0 flex items-center justify-center bg-gray-200">
          <div className="text-center bg-white/80 p-8 rounded-xl">
            <Truck className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 font-medium">Nenhuma localização registrada</p>
            <p className="text-sm text-gray-400 mt-1">
              As posições dos veículos serão exibidas após a integração com a Rastron.
            </p>
          </div>
        </div>
      ) : (
        <MapContainer
          center={center}
          zoom={vehiclesWithLocation.length > 1 ? 5 : 12}
          minZoom={3}
          maxBounds={SOUTH_AMERICA_BOUNDS}
          maxBoundsViscosity={1}
          className="w-full h-full"
          style={{ minHeight: '100%' }}
          zoomControl={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <FlyToSelected selectedVehicleId={selectedVehicleId} locations={locations} />
          <MapFullscreenResize />

          {vehiclesWithLocation.map((vehicle) => {
            const loc = locations.get(vehicle.id)!;
            const isSelected = vehicle.id === selectedVehicleId;
            const icon = createVehicleIcon(vehicle.status, isSelected);

            return (
              <Marker
                key={vehicle.id}
                position={[Number(loc.lat), Number(loc.lng)]}
                icon={icon}
                eventHandlers={{
                  click: () => onSelectVehicle(isSelected ? null : vehicle.id),
                }}
              >
                <Popup>
                  <div className="min-w-[200px]">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-sm text-gray-900">{vehicle.plate}</h3>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                          vehicle.status === 'active'
                            ? 'bg-green-100 text-green-700'
                            : vehicle.status === 'maintenance'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {vehicle.status === 'active'
                          ? 'Ativo'
                          : vehicle.status === 'maintenance'
                          ? 'Manutenção'
                          : 'Parado'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <div className="text-gray-500">Veículo</div>
                        <div className="font-semibold text-gray-900">
                          {vehicle.brand} {vehicle.model}
                        </div>
                      </div>
                      <div>
                        <div className="text-gray-500">Quilometragem</div>
                        <div className="font-semibold text-gray-900">
                          {vehicle.currentMileage.toLocaleString('pt-BR')} km
                        </div>
                      </div>
                    </div>
                    <div className="text-xs border-t border-gray-100 pt-2 mt-2">
                      <div className="text-gray-500 mb-0.5">Coordenadas:</div>
                      <div className="font-medium text-gray-900">
                        {Number(loc.lat).toFixed(5)}, {Number(loc.lng).toFixed(5)}
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      )}

      {/* Fullscreen toggle - acima da atribuição Leaflet, com folga para não sobrepor */}
      <div className="absolute bottom-14 right-4 z-[1000] flex shrink-0">
        <button
          type="button"
          onClick={toggleFullscreen}
          className="flex items-center justify-center w-11 h-11 min-w-[2.75rem] min-h-[2.75rem] p-2.5 rounded-lg bg-white shadow-lg border border-gray-200 text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors overflow-visible"
          title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
        >
          {isFullscreen ? <Minimize2 className="w-5 h-5 shrink-0" /> : <Maximize2 className="w-5 h-5 shrink-0" />}
        </button>
      </div>

      {/* Status Legend (top-right overlay) */}
      <div className="absolute top-4 right-4 z-[1000] bg-white p-3 rounded-lg shadow-lg border border-gray-200 w-48 opacity-90 hover:opacity-100 transition-opacity">
        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
          Status da Frota
        </h4>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-gray-900">Em trânsito</span>
            </div>
            <span className="font-bold">{statusCounts.active}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-yellow-500" />
              <span className="text-gray-900">Parados</span>
            </div>
            <span className="font-bold">{statusCounts.inactive}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span className="text-gray-900">Manutenção</span>
            </div>
            <span className="font-bold">{statusCounts.maintenance}</span>
          </div>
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
