import React from 'react';
import { Truck } from 'lucide-react';
import { Card } from '../ui/Card';
import { mockVehicleConsumption } from '../../data/fuelMockData';

const statusConfig = {
  efficient: { color: 'text-green-500', label: 'Eficiente' },
  average: { color: 'text-yellow-500', label: 'Na média' },
  below: { color: 'text-red-500', label: 'Abaixo da meta' },
} as const;

export const FuelVehicleConsumption: React.FC = () => {
  return (
    <Card title="Consumo Médio por Veículo" icon={Truck}>
      <div className="space-y-3">
        {mockVehicleConsumption.map((vehicle) => {
          const config = statusConfig[vehicle.status];
          return (
            <div
              key={vehicle.plate}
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
                  {vehicle.kmPerLiter} km/L
                </p>
                <p className="text-[10px] text-gray-400">{config.label}</p>
              </div>
            </div>
          );
        })}

        <button className="w-full mt-2 text-xs text-green-600 hover:text-green-700 font-medium text-center py-2 transition">
          Ver todos os veículos
        </button>
      </div>
    </Card>
  );
};
