import React, { useState, useEffect } from 'react';
import { getToken } from '@japhub/shared';
import { apiUrl } from '@japhub/shared';
import { MapSidebar } from '@/components/map/MapSidebar';
import { MapView } from '@/components/map/MapView';
import { vehicleApi } from '@/services/vehicleApi';
import { Vehicle } from '@/types/vehicle';
import toast from 'react-hot-toast';

import type { LocationItem } from '@/components/map/MapVehicleCard';

export const JapFleetMapPage: React.FC = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [locations, setLocations] = useState<Map<string, LocationItem>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const refreshLocations = React.useCallback(async () => {
    try {
      const locationsData = await fetchLocations();
      const locMap = new Map<string, LocationItem>();
      for (const loc of locationsData) {
        locMap.set(loc.vehicleId, loc);
      }
      setLocations(locMap);
    } catch {
      setLocations(new Map());
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [vehiclesList, locationsData] = await Promise.all([
          vehicleApi.listVehicles({ limit: 500 }),
          fetchLocations(),
        ]);
        setVehicles(vehiclesList);

        const locMap = new Map<string, LocationItem>();
        for (const loc of locationsData) {
          locMap.set(loc.vehicleId, loc);
        }
        setLocations(locMap);
      } catch (err: any) {
        toast.error(err?.message || 'Erro ao carregar dados');
        setVehicles([]);
        setLocations(new Map());
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-japhub-gray-dark mx-auto" />
          <p className="mt-4 text-japhub-gray-medium">Carregando mapa...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="-mx-4 sm:-mx-6 md:-mx-8 lg:-mx-10 -mt-6 md:-mt-10 -mb-8 md:-mb-16 flex"
      style={{ height: 'calc(100vh - 64px)' }}
    >
      <MapSidebar
        vehicles={vehicles}
        locations={locations}
        selectedVehicleId={selectedVehicleId}
        onSelectVehicle={setSelectedVehicleId}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onRefreshLocations={refreshLocations}
      />
      <MapView
        vehicles={vehicles}
        locations={locations}
        selectedVehicleId={selectedVehicleId}
        onSelectVehicle={setSelectedVehicleId}
      />
    </div>
  );
};

async function fetchLocations(): Promise<LocationItem[]> {
  try {
    const token = getToken();
    const res = await fetch(apiUrl.vehicleLocations.latest(), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return json.data ?? [];
  } catch {
    return [];
  }
}
