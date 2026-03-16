import React, { useMemo, useState } from 'react';
import { Vehicle } from '@/types/vehicle';
import { MapVehicleCard, LocationItem } from './MapVehicleCard';
import { Search, Truck, MapPin, RefreshCw } from 'lucide-react';
import { vehicleApi } from '@/services/vehicleApi';
import toast from 'react-hot-toast';

interface MapSidebarProps {
  vehicles: Vehicle[];
  locations: Map<string, LocationItem>;
  selectedVehicleId: string | null;
  onSelectVehicle: (id: string | null) => void;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  onRefreshLocations?: () => Promise<void>;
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
  onRefreshLocations,
}) => {
  const [testVehicleId, setTestVehicleId] = useState<string>('');
  const [isSendingLocation, setIsSendingLocation] = useState(false);

  const vehiclesForTest = useMemo(() => {
    const list = [...vehicles];
    const celular = list.find((v) => v.plate.toUpperCase() === 'CELULAR');
    if (celular) {
      const rest = list.filter((v) => v.id !== celular.id);
      return [celular, ...rest];
    }
    return list;
  }, [vehicles]);

  const handleSendMyLocation = async () => {
    if (!testVehicleId) {
      toast.error('Selecione um veículo para teste');
      return;
    }
    if (!navigator.geolocation) {
      toast.error('Geolocalização não disponível neste navegador');
      return;
    }
    if (!window.isSecureContext) {
      toast.error('Localização só funciona em HTTPS ou localhost');
      return;
    }
    setIsSendingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await vehicleApi.sendVehicleLocation(
            testVehicleId,
            position.coords.latitude,
            position.coords.longitude,
            'mobile'
          );
          toast.success('Localização enviada! O mapa será atualizado.');
          await onRefreshLocations?.();
        } catch (err: any) {
          toast.error(err?.message || 'Erro ao enviar localização');
        } finally {
          setIsSendingLocation(false);
        }
      },
      (err) => {
        setIsSendingLocation(false);
        if (err.code === 1) toast.error('Permissão de localização negada');
        else if (err.code === 2) toast.error('Posição indisponível');
        else if (err.code === 3) toast.error('Tempo esgotado ao obter localização');
        else toast.error('Erro ao obter localização');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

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
      {/* Title */}
      <div className="px-4 pt-4 pb-3 border-b border-gray-200">
        <h1 className="text-lg font-semibold text-gray-900">Mapa da Frota</h1>
        <p className="text-xs text-gray-500 mt-0.5">Localização dos veículos em tempo real.</p>
      </div>

      {/* Search & Filters */}
      <div className="p-4 border-b border-gray-200">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar veículo por placa..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-md text-sm text-gray-900 focus:ring-2 focus:ring-japhub-gray-dark/30 focus:border-japhub-gray-dark outline-none transition-all"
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

      {/* Teste de localização */}
      <div className="p-4 border-b border-gray-200 bg-green-50/50">
        <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2 mb-2">
          <MapPin className="w-4 h-4 text-green-600" />
          Teste de localização
        </h3>
        <p className="text-xs text-gray-600 mb-3">
          Use um veículo de teste (ex.: CELULAR). No celular, permita o acesso à localização para enviar sua posição ao mapa.
        </p>
        <select
          value={testVehicleId}
          onChange={(e) => setTestVehicleId(e.target.value)}
          className="w-full mb-2 px-3 py-2 border border-gray-200 rounded-md text-sm bg-white text-gray-900 focus:ring-2 focus:ring-japhub-gray-dark/30 focus:border-japhub-gray-dark"
        >
          <option value="">Selecione o veículo para teste</option>
          {vehiclesForTest.map((v) => (
            <option key={v.id} value={v.id}>
              {v.plate} – {v.brand} {v.model}
              {v.plate.toUpperCase() === 'CELULAR' ? ' (recomendado)' : ''}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleSendMyLocation}
          disabled={isSendingLocation || !testVehicleId}
          className="w-full py-2 px-3 rounded-md text-sm font-medium bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isSendingLocation ? (
            'Obtendo localização...'
          ) : (
            <>
              <MapPin className="w-4 h-4" />
              Enviar minha localização agora
            </>
          )}
        </button>
        {onRefreshLocations && (
          <button
            type="button"
            onClick={() => onRefreshLocations()}
            className="w-full mt-2 py-1.5 px-3 rounded-md text-xs font-medium text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 flex items-center justify-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Atualizar localizações
          </button>
        )}
        {!window.isSecureContext && (
          <p className="text-xs text-amber-700 mt-2">Localização requer HTTPS ou localhost.</p>
        )}
      </div>

      {/* Vehicle List - pr-4 reserva espaço para a scrollbar não sobrepor o conteúdo */}
      <div className="flex-1 overflow-y-auto p-2 pr-4 space-y-2">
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
