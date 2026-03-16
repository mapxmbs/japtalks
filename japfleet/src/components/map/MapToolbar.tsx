import React, { useMemo, useState } from 'react';
import { Vehicle } from '@/types/vehicle';
import { LocationItem } from './MapVehicleCard';
import { Search, MapPin, RefreshCw, ChevronDown } from 'lucide-react';
import { vehicleApi } from '@/services/vehicleApi';
import toast from 'react-hot-toast';

interface MapToolbarProps {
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

export const MapToolbar: React.FC<MapToolbarProps> = ({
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
  const [vehiclesOpen, setVehiclesOpen] = useState(false);

  const vehiclesForTest = useMemo(() => {
    const list = [...vehicles];
    const celular = list.find((v) => v.plate.toUpperCase() === 'CELULAR');
    if (celular) {
      const rest = list.filter((v) => v.id !== celular.id);
      return [celular, ...rest];
    }
    return list;
  }, [vehicles]);

  const counts = useMemo(() => {
    const total = vehicles.length;
    const active = vehicles.filter((v) => v.status === 'active').length;
    const maintenance = vehicles.filter((v) => v.status === 'maintenance').length;
    return { total, active, maintenance };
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

  const filters = [
    { key: 'all', label: `Todos (${counts.total})` },
    { key: 'active', label: `Ativos (${counts.active})` },
    { key: 'maintenance', label: `Manutenção (${counts.maintenance})` },
  ];

  return (
    <div className="flex-shrink-0 bg-white border-b border-gray-200 px-4 py-3 flex flex-wrap items-center gap-3">
      {/* Busca */}
      <div className="relative w-48 min-w-[140px]">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-japhub-gray-medium" />
        <input
          type="text"
          placeholder="Buscar por placa..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-8 pr-3 py-2 bg-japhub-gray-light border border-gray-200 rounded-xl text-sm text-japhub-text placeholder:text-japhub-gray-medium focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark outline-none transition-all"
        />
      </div>

      {/* Filtros por status */}
      <div className="flex gap-1.5">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => onStatusFilterChange(f.key)}
            className={`text-xs px-3 py-1.5 rounded-full font-medium whitespace-nowrap transition-colors ${
              statusFilter === f.key
                ? 'bg-japhub-gray-dark text-white'
                : 'bg-japhub-gray-light text-japhub-gray-medium hover:bg-gray-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-w-0" />

      {/* Teste de localização */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={testVehicleId}
          onChange={(e) => setTestVehicleId(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white text-japhub-text focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark min-w-[180px]"
          title="Veículo para teste de localização"
        >
          <option value="">Teste: selecione veículo</option>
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
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium bg-japhub-gray-dark text-white hover:bg-japhub-black disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <MapPin className="w-4 h-4" />
          {isSendingLocation ? 'Obtendo...' : 'Enviar localização'}
        </button>
        {onRefreshLocations && (
          <button
            type="button"
            onClick={() => onRefreshLocations()}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-japhub-gray-medium bg-japhub-gray-light border border-gray-200 hover:bg-gray-200/80 transition-colors"
            title="Atualizar localizações"
          >
            <RefreshCw className="w-4 h-4" />
            Atualizar
          </button>
        )}
      </div>

      {/* Dropdown lista de veículos */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setVehiclesOpen((o) => !o)}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium bg-japhub-gray-light border border-gray-200 hover:bg-gray-200/80 text-japhub-text"
        >
          Veículos ({filteredVehicles.length})
          <ChevronDown className={`w-4 h-4 transition-transform ${vehiclesOpen ? 'rotate-180' : ''}`} />
        </button>
        {vehiclesOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              aria-hidden
              onClick={() => setVehiclesOpen(false)}
            />
            <div className="absolute right-0 top-full mt-1 z-50 w-72 max-h-80 overflow-y-auto bg-white rounded-xl shadow-lg border border-gray-200 py-2">
              {filteredVehicles.length === 0 ? (
                <p className="px-4 py-6 text-sm text-japhub-gray-medium text-center">Nenhum veículo encontrado</p>
              ) : (
                <ul className="py-1">
                  {filteredVehicles.slice(0, 50).map((vehicle) => {
                    const loc = locations.get(vehicle.id);
                    const isSelected = selectedVehicleId === vehicle.id;
                    return (
                      <li key={vehicle.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectVehicle(isSelected ? null : vehicle.id);
                            setVehiclesOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm flex items-center justify-between gap-2 hover:bg-japhub-gray-light ${
                            isSelected ? 'bg-japhub-gray-light font-medium' : ''
                          }`}
                        >
                          <span className="truncate">
                            {vehicle.plate} — {vehicle.brand} {vehicle.model}
                          </span>
                          {loc && (
                            <span className="text-xs text-japhub-gray-medium shrink-0">
                              {Number(loc.lat).toFixed(4)}, {Number(loc.lng).toFixed(4)}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {filteredVehicles.length > 50 && (
                <p className="px-4 py-2 text-xs text-japhub-gray-medium border-t border-gray-100">
                  Exibindo os 50 primeiros. Use a busca para refinar.
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
