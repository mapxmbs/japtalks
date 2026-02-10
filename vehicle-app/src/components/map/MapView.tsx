import React, { useMemo } from 'react';
import { Vehicle } from '@/types/vehicle';
import { LocationItem } from './MapVehicleCard';
import { Truck, Plus, Minus, Navigation } from 'lucide-react';

interface MapViewProps {
  vehicles: Vehicle[];
  locations: Map<string, LocationItem>;
  selectedVehicleId: string | null;
  onSelectVehicle: (id: string | null) => void;
}

/** Simple hash to get consistent pseudo-random position from vehicleId */
const hashPosition = (id: string): { x: number; y: number } => {
  let h1 = 0;
  let h2 = 0;
  for (let i = 0; i < id.length; i++) {
    h1 = (h1 * 31 + id.charCodeAt(i)) % 10007;
    h2 = (h2 * 37 + id.charCodeAt(i)) % 10009;
  }
  // Keep within 10%-90% of area to avoid edges
  return {
    x: 10 + (h1 % 80),
    y: 10 + (h2 % 80),
  };
};

const getMarkerColor = (status: Vehicle['status']) => {
  switch (status) {
    case 'active':
      return 'bg-gray-700 hover:bg-green-500';
    case 'maintenance':
      return 'bg-yellow-500 hover:bg-yellow-600';
    case 'inactive':
      return 'bg-gray-400 hover:bg-gray-500';
    default:
      return 'bg-gray-500';
  }
};

export const MapView: React.FC<MapViewProps> = ({
  vehicles,
  locations,
  selectedVehicleId,
  onSelectVehicle,
}) => {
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

  const selectedVehicle = selectedVehicleId
    ? vehicles.find((v) => v.id === selectedVehicleId)
    : null;
  const selectedLocation = selectedVehicleId
    ? locations.get(selectedVehicleId)
    : undefined;

  return (
    <div
      className="flex-1 relative overflow-hidden"
      style={{
        backgroundColor: '#e5e7eb',
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239ca3af' fill-opacity='0.2'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
      }}
    >
      {/* SVG road lines overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-40">
        <svg width="100%" height="100%">
          <path
            d="M-100,500 C200,450 400,600 800,500 S1200,300 1600,400"
            fill="none"
            stroke="#9ca3af"
            strokeWidth="12"
          />
          <path
            d="M200,0 C250,300 100,600 200,900"
            fill="none"
            stroke="#9ca3af"
            strokeWidth="12"
          />
          <path
            d="M600,0 C550,200 650,400 600,900"
            fill="none"
            stroke="#9ca3af"
            strokeWidth="8"
          />
          <path
            d="M0,200 C300,250 600,150 1200,250"
            fill="none"
            stroke="#9ca3af"
            strokeWidth="10"
          />
        </svg>
      </div>

      {/* Vehicle markers */}
      {vehiclesWithLocation.map((vehicle) => {
        const pos = hashPosition(vehicle.id);
        const isSelected = vehicle.id === selectedVehicleId;

        return (
          <div
            key={vehicle.id}
            className="absolute group z-10"
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {/* Pulse ring for selected */}
            {isSelected && (
              <div className="absolute -inset-4 bg-green-500/20 rounded-full animate-ping" />
            )}

            {/* Marker */}
            <div
              onClick={() => onSelectVehicle(isSelected ? null : vehicle.id)}
              className={`relative cursor-pointer rounded-full flex items-center justify-center shadow-lg border-2 border-white transition-all ${
                isSelected
                  ? 'w-10 h-10 bg-green-500 text-white scale-110'
                  : `w-8 h-8 text-white ${getMarkerColor(vehicle.status)}`
              }`}
            >
              <Truck className={isSelected ? 'w-5 h-5' : 'w-4 h-4'} />
              {vehicle.status === 'maintenance' && !isSelected && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border border-white" />
              )}
            </div>

            {/* Tooltip on hover (not selected) */}
            {!isSelected && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                {vehicle.plate}
              </div>
            )}
          </div>
        );
      })}

      {/* Selected vehicle popup */}
      {selectedVehicle && selectedLocation && (
        <div
          className="absolute z-20"
          style={{
            left: `${hashPosition(selectedVehicle.id).x}%`,
            top: `${hashPosition(selectedVehicle.id).y}%`,
            transform: 'translate(-50%, -100%) translateY(-32px)',
          }}
        >
          <div className="w-64 bg-white rounded-lg shadow-xl p-3 border border-gray-200">
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-bold text-sm text-gray-900">{selectedVehicle.plate}</h3>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                  selectedVehicle.status === 'active'
                    ? 'bg-green-100 text-green-700'
                    : selectedVehicle.status === 'maintenance'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}
              >
                {selectedVehicle.status === 'active'
                  ? 'Ativo'
                  : selectedVehicle.status === 'maintenance'
                  ? 'Manutenção'
                  : 'Parado'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs mb-2">
              <div>
                <div className="text-gray-500">Veículo</div>
                <div className="font-semibold text-gray-900">
                  {selectedVehicle.brand} {selectedVehicle.model}
                </div>
              </div>
              <div>
                <div className="text-gray-500">Quilometragem</div>
                <div className="font-semibold text-gray-900">
                  {selectedVehicle.currentMileage.toLocaleString('pt-BR')} km
                </div>
              </div>
            </div>
            <div className="text-xs border-t border-gray-100 pt-2">
              <div className="text-gray-500 mb-0.5">Coordenadas:</div>
              <div className="font-medium text-gray-900">
                {Number(selectedLocation.lat).toFixed(5)},{' '}
                {Number(selectedLocation.lng).toFixed(5)}
              </div>
            </div>
            {/* Arrow */}
            <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-8 border-transparent border-t-white" />
          </div>
        </div>
      )}

      {/* Status Legend (top-right) */}
      <div className="absolute top-4 right-4 bg-white p-3 rounded-lg shadow-lg border border-gray-200 w-48 opacity-90 hover:opacity-100 transition-opacity">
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

      {/* Zoom controls (bottom-right) */}
      <div className="absolute right-4 bottom-8 flex flex-col gap-2 z-10">
        <button className="bg-white p-2 rounded shadow-md text-gray-600 hover:bg-gray-50 transition-colors">
          <Plus className="w-5 h-5" />
        </button>
        <button className="bg-white p-2 rounded shadow-md text-gray-600 hover:bg-gray-50 transition-colors">
          <Minus className="w-5 h-5" />
        </button>
        <button className="bg-white p-2 rounded shadow-md text-gray-600 hover:bg-gray-50 transition-colors mt-2">
          <Navigation className="w-5 h-5" />
        </button>
      </div>

      {/* Empty state when no vehicles have location */}
      {vehiclesWithLocation.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center bg-white/80 p-8 rounded-xl">
            <Truck className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 font-medium">Nenhuma localização registrada</p>
            <p className="text-sm text-gray-400 mt-1">
              O app mobile JapFleet enviará as posições dos veículos.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
