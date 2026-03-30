import React, { useState, useEffect } from 'react';
import { getToken } from '@japhub/shared';
import { apiUrl } from '@japhub/shared';
import { MapToolbar } from '@/components/map/MapToolbar';
import { MapView } from '@/components/map/MapView';
import { useVehiclesCache } from '../hooks/useVehiclesCache';
import toast from 'react-hot-toast';

import type { LocationItem } from '@/components/map/MapVehicleCard';

export const JapFleetMapPage: React.FC = () => {
  const { vehicles, loading: vehiclesLoading } = useVehiclesCache({ limit: 500 });
  const [locations, setLocations] = useState<Map<string, LocationItem>>(new Map());
  const [locationsLoading, setLocationsLoading] = useState(true);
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
    const loadLocations = async () => {
      setLocationsLoading(true);
      try {
        const locationsData = await fetchLocations();
        const locMap = new Map<string, LocationItem>();
        for (const loc of locationsData) {
          locMap.set(loc.vehicleId, loc);
        }
        setLocations(locMap);
      } catch (err: any) {
        toast.error(err?.message || 'Erro ao carregar dados');
        setLocations(new Map());
      } finally {
        setLocationsLoading(false);
      }
    };
    loadLocations();
  }, []);

  const isLoading = vehiclesLoading || locationsLoading;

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
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <MapToolbar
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
      <div className="flex-1 min-h-0 flex flex-col">
        <MapView
          vehicles={vehicles}
          locations={locations}
          selectedVehicleId={selectedVehicleId}
          onSelectVehicle={setSelectedVehicleId}
        />
      </div>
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
