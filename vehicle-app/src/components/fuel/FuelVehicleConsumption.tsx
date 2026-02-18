import React, { useState, useEffect } from 'react';
import { Truck } from 'lucide-react';
import { Card } from '../ui/Card';
import { vehicleApi } from '../../services/vehicleApi';

interface VehicleRankingItem {
  vehicleId: string;
  plate: string;
  model: string;
  kmPerLiter: number;
}

function getStatus(kmPerLiter: number): 'efficient' | 'average' | 'below' {
  if (kmPerLiter >= 4.0) return 'efficient';
  if (kmPerLiter >= 3.0) return 'average';
  return 'below';
}

const statusConfig = {
  efficient: { color: 'text-green-500', label: 'Eficiente' },
  average: { color: 'text-yellow-500', label: 'Na média' },
  below: { color: 'text-red-500', label: 'Abaixo da meta' },
} as const;

export const FuelVehicleConsumption: React.FC = () => {
  const [ranking, setRanking] = useState<VehicleRankingItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    vehicleApi
      .getFuelStats()
      .then((stats) => setRanking(stats.vehicleRanking))
      .catch(() => setRanking([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Card title="Consumo Médio por Veículo" icon={Truck}>
      <div className="space-y-3">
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
          ranking.map((vehicle) => {
            const status = getStatus(vehicle.kmPerLiter);
            const config = statusConfig[status];
            return (
              <div
                key={vehicle.vehicleId}
                className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition"
              >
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
                    {vehicle.kmPerLiter.toFixed(1)} km/L
                  </p>
                  <p className="text-[10px] text-gray-400">{config.label}</p>
                </div>
              </div>
            );
          })
        )}

        <button className="w-full mt-2 text-xs text-green-600 hover:text-green-700 font-medium text-center py-2 transition">
          Ver todos os veículos
        </button>
      </div>
    </Card>
  );
};
