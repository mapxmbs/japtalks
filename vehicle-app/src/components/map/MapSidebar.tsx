import React, { useMemo } from 'react';
import { Vehicle } from '@/types/vehicle';
import { MapVehicleCard, LocationItem } from './MapVehicleCard';
import { Search, Truck } from 'lucide-react';

interface MapSidebarProps {
  vehicles: Vehicle[];
  locations: Map<string, LocationItem>;
  selectedVehicleId: string | null;
  onSelectVehicle: (id: string | null) => void;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
}

export const MapSidebar: React.FC<MapSidebarProps> = ({
  vehicles,
  locations,
  selectedVehicleId,
  onSelectVehicle,
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
}) => {
  const counts = useMemo(() => {
    const total = vehicles.length;
    const active = vehicles.filter((v) => v.status === 'active').length;
    const maintenance = vehicles.filter((v) => v.status === 'maintenance').length;
    const inactive = vehicles.filter((v) => v.status === 'inactive').length;
    return { total, active, maintenance, inactive };
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    let filtered = [...vehicles];

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (v) =>
          v.plate.toLowerCase().includes(search) ||
          v.brand.toLowerCase().includes(search) ||
          v.model.toLowerCase().includes(search)
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((v) => v.status === statusFilter);
    }

    return filtered;
  }, [vehicles, searchTerm, statusFilter]);

  const filters = [
    { key: 'all', label: `Todos (${counts.total})` },
    { key: 'active', label: `Ativos (${counts.active})` },
    { key: 'maintenance', label: `Manutenção (${counts.maintenance})` },
  ];

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col z-10 shadow-lg flex-shrink-0">
      {/* Search & Filters */}
      <div className="p-4 border-b border-gray-200">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar veículo por placa..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-md text-sm text-gray-900 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all"
          />
        </div>
        <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => onStatusFilterChange(f.key)}
              className={`text-xs px-3 py-1 rounded-full font-medium whitespace-nowrap transition-colors ${
                statusFilter === f.key
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Vehicle List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {filteredVehicles.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Truck className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Nenhum veículo encontrado.</p>
          </div>
        ) : (
          filteredVehicles.map((vehicle) => (
            <MapVehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              location={locations.get(vehicle.id)}
              isSelected={selectedVehicleId === vehicle.id}
              onClick={() =>
                onSelectVehicle(selectedVehicleId === vehicle.id ? null : vehicle.id)
              }
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="flex justify-between text-xs text-gray-400">
          <span>{filteredVehicles.length} veículos</span>
          <span>JapFleet</span>
        </div>
      </div>
    </div>
  );
};
