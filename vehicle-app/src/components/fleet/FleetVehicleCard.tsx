import React from 'react';
import { Vehicle, Maintenance } from '@/types/vehicle';
import { Truck, FileEdit, Pencil } from 'lucide-react';
import { format } from 'date-fns';

interface FleetVehicleCardProps {
  vehicle: Vehicle;
  lastMaintenance?: Maintenance;
  onEdit?: () => void;
  onViewDetails?: (vehicle: Vehicle) => void;
  onNewLog?: (vehicle: Vehicle) => void;
}

const getStatusConfig = (status: Vehicle['status']) => {
  switch (status) {
    case 'active':
      return { label: 'Ativo', bg: 'bg-green-100', text: 'text-green-800', dot: 'bg-green-600' };
    case 'maintenance':
      return { label: 'Manutenção', bg: 'bg-yellow-100', text: 'text-yellow-800', dot: 'bg-yellow-600' };
    case 'inactive':
      return { label: 'Inativo', bg: 'bg-gray-100', text: 'text-gray-800', dot: 'bg-gray-500' };
    default:
      return { label: status, bg: 'bg-gray-100', text: 'text-gray-800', dot: 'bg-gray-500' };
  }
};

/**
 * Calcula saúde do veículo no cliente a partir de vehicle + última manutenção
 * (dados de listVehicles e listMaintenances).
 * Retorna null quando não há dados suficientes (ex.: sem última manutenção válida) → exibir "N/A".
 */
export const calculateHealth = (vehicle: Vehicle, lastMaintenance?: Maintenance): number | null => {
  if (vehicle.status === 'inactive') return 50;
  if (vehicle.status === 'maintenance') return 35;

  if (!lastMaintenance?.date) return null;
  const dateMs = new Date(lastMaintenance.date).getTime();
  if (Number.isNaN(dateMs)) return null;

  const daysSinceMaintenance = Math.floor(
    (Date.now() - dateMs) / (1000 * 60 * 60 * 24)
  );
  if (daysSinceMaintenance < 0 || !Number.isFinite(daysSinceMaintenance)) return null;

  if (daysSinceMaintenance <= 30) return 95;
  if (daysSinceMaintenance <= 90) return 80;
  if (daysSinceMaintenance <= 180) return 65;
  if (daysSinceMaintenance <= 365) return 45;
  return 30;
};

export const getHealthColor = (health: number): string => {
  if (health >= 70) return 'bg-green-500';
  if (health >= 40) return 'bg-yellow-500';
  return 'bg-red-500';
};

export const FleetVehicleCard: React.FC<FleetVehicleCardProps> = ({
  vehicle,
  lastMaintenance,
  onEdit,
  onViewDetails,
  onNewLog,
}) => {
  const statusConfig = getStatusConfig(vehicle.status);
  const health = calculateHealth(vehicle, lastMaintenance);
  const healthColor = health !== null ? getHealthColor(health) : 'bg-gray-300';

  const lastRevisionText = lastMaintenance
    ? format(new Date(lastMaintenance.date), 'dd/MM/yyyy')
    : 'N/A';

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-card hover:shadow-md transition duration-200 flex flex-col">
      <div className="p-5 flex-1">
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center text-gray-600">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">{vehicle.plate}</h3>
              <p className="text-sm text-gray-500">
                {vehicle.brand} {vehicle.model} &bull; {vehicle.year}
              </p>
            </div>
          </div>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.text}`}
          >
            <span className={`w-1.5 h-1.5 ${statusConfig.dot} rounded-full mr-1.5`} />
            {statusConfig.label}
          </span>
        </div>

        {/* Info Boxes */}
        <div className="grid grid-cols-2 gap-4 my-4">
          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="text-xs text-gray-500 mb-1">Quilometragem</div>
            <div className="font-semibold text-gray-900">
              {vehicle.currentMileage.toLocaleString('pt-BR')} km
            </div>
          </div>
          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="text-xs text-gray-500 mb-1">Última Revisão</div>
            <div className="font-semibold text-gray-900">{lastRevisionText}</div>
          </div>
        </div>

        {/* Health Bar */}
        <div className="mt-2">
          {health !== null ? (
            <>
              <div className="w-full bg-gray-200 rounded-full h-1.5 mb-1">
                <div
                  className={`${healthColor} h-1.5 rounded-full transition-all`}
                  style={{ width: `${health}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>Saúde do veículo</span>
                <span>{health}%</span>
              </div>
            </>
          ) : (
            <div className="flex justify-between text-xs text-gray-500">
              <span>Saúde do veículo</span>
              <span className="text-gray-400">N/A</span>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-100 p-3 rounded-b-xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => vehicle?.id && onViewDetails?.(vehicle)}
            className="text-sm font-medium text-gray-600 hover:text-gray-900 transition"
          >
            Ver Detalhes
          </button>
          <button
            type="button"
            onClick={() => vehicle?.id && onNewLog?.(vehicle)}
            className="text-sm font-medium text-gray-600 hover:text-gray-900 transition flex items-center gap-1.5"
          >
            <FileEdit className="w-3.5 h-3.5 text-gray-400" aria-hidden />
            Registrar Manutenção
          </button>
        </div>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded transition"
            title="Editar veículo"
          >
            <Pencil className="w-4 h-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
};
