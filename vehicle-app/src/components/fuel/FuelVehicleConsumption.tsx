import React, { useState, useEffect } from 'react';
import { Truck } from 'lucide-react';
import { Card } from '../ui/Card';
import { Modal } from '../ui/Modal';
import { vehicleApi } from '../../services/vehicleApi';

const INITIAL_VISIBLE = 4;

interface VehicleRankingItem {
  vehicleId: string;
  plate: string;
  model: string;
  kmPerLiter: number | null;
}

function getStatus(kmPerLiter: number | null): 'efficient' | 'average' | 'below' | 'nodata' {
  if (kmPerLiter === null) return 'nodata';
  if (kmPerLiter >= 4.0) return 'efficient';
  if (kmPerLiter >= 3.0) return 'average';
  return 'below';
}

const statusConfig = {
  efficient: { color: 'text-green-500', label: 'Eficiente' },
  average:   { color: 'text-yellow-500', label: 'Na média' },
  below:     { color: 'text-red-500', label: 'Abaixo da meta' },
  nodata:    { color: 'text-gray-400', label: 'Sem dados de km' },
} as const;

function VehicleRow({ vehicle }: { vehicle: VehicleRankingItem }) {
  const status = getStatus(vehicle.kmPerLiter);
  const config = statusConfig[status];
  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center shadow-sm">
          <Truck className="w-4 h-4 text-gray-400" />
        </div>
        <div>
          <p className="text-sm font-bold text-gray-900">{vehicle.model}</p>
          <p className="text-xs text-gray-500">Placa: {vehicle.plate}</p>
        </div>
      </div>
      <div className="text-right">
        <p className={`text-sm font-bold ${config.color}`}>
          {vehicle.kmPerLiter !== null ? `${vehicle.kmPerLiter.toFixed(1)} km/L` : '—'}
        </p>
        <p className="text-[10px] text-gray-400">{config.label}</p>
      </div>
    </div>
  );
}

interface FuelVehicleConsumptionProps {
  vehicleId?: string;
  from?: string;
  to?: string;
}

export const FuelVehicleConsumption: React.FC<FuelVehicleConsumptionProps> = ({ vehicleId, from, to }) => {
  const [ranking, setRanking] = useState<VehicleRankingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [allVehiclesModalOpen, setAllVehiclesModalOpen] = useState(false);

  useEffect(() => {
    vehicleApi
      .getFuelStats(vehicleId, from, to)
      .then((stats) => setRanking(stats.vehicleRanking))
      .catch(() => setRanking([]))
      .finally(() => setLoading(false));
  }, [vehicleId, from, to]);

  const previewRanking = ranking.slice(0, INITIAL_VISIBLE);

  return (
    <>
      <Card fillHeight title="Consumo Médio por Veículo" icon={Truck}>
        <div className="space-y-3 flex-1 min-h-0 overflow-y-auto">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gray-200" />
                  <div>
                    <div className="h-4 bg-gray-200 rounded w-28 mb-1" />
                    <div className="h-3 bg-gray-200 rounded w-20" />
                  </div>
                </div>
                <div className="h-4 bg-gray-200 rounded w-16" />
              </div>
            ))
          ) : ranking.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">Nenhum dado de consumo disponível.</p>
          ) : (
            previewRanking.map((vehicle) => (
              <VehicleRow key={vehicle.vehicleId} vehicle={vehicle} />
            ))
          )}
        </div>
        {!loading && ranking.length > INITIAL_VISIBLE && (
          <button
            type="button"
            onClick={() => setAllVehiclesModalOpen(true)}
            className="w-full mt-2 flex-shrink-0 text-xs text-green-600 hover:text-green-700 font-medium text-center py-2 transition"
          >
            Ver todos os veículos ({ranking.length})
          </button>
        )}
      </Card>

      <Modal
        isOpen={allVehiclesModalOpen}
        onClose={() => setAllVehiclesModalOpen(false)}
        title="Consumo Médio por Veículo"
        size="lg"
      >
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          {ranking.map((vehicle) => (
            <VehicleRow key={vehicle.vehicleId} vehicle={vehicle} />
          ))}
        </div>
      </Modal>
    </>
  );
};
