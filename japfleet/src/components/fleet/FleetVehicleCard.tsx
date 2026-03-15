import React, { useState, useEffect, memo } from 'react';
import { Vehicle, Maintenance } from '@/types/vehicle';
import { Truck, FileEdit, Pencil } from 'lucide-react';
import { format } from 'date-fns';
import { vehicleApi } from '@/services/vehicleApi';

interface FleetVehicleCardProps {
  vehicle: Vehicle;
  lastMaintenance?: Maintenance;
  /** Custo de combustível no mês para este veículo. */
  monthlyFuelCost?: number;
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

const formatCurrency = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const FleetVehicleCard: React.FC<FleetVehicleCardProps> = memo(({
  vehicle,
  lastMaintenance,
  monthlyFuelCost,
  onEdit,
  onViewDetails,
  onNewLog,
}) => {
  const statusConfig = getStatusConfig(vehicle.status);
  const lastRevisionText = lastMaintenance
    ? format(new Date(lastMaintenance.date.slice(0, 10) + 'T12:00:00'), 'dd/MM/yyyy')
    : 'N/A';

  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!vehicle.profilePhotoId) {
      setProfilePhotoUrl(null);
      return;
    }
    let cancelled = false;
    vehicleApi.getSignedUrl(vehicle.profilePhotoId).then((url) => {
      if (!cancelled && url) setProfilePhotoUrl(url);
    }).catch(() => {
      if (!cancelled) setProfilePhotoUrl(null);
    });
    return () => { cancelled = true; };
  }, [vehicle.profilePhotoId]);

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-card hover:shadow-md transition duration-200 flex flex-col">
      <div className="p-5 flex-1">
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-start gap-3 min-h-0">
            <div className="w-12 h-12 min-w-[3rem] min-h-[3rem] rounded-lg overflow-hidden shrink-0 relative bg-gray-100 flex items-center justify-center text-gray-600">
              {profilePhotoUrl ? (
                <img
                  src={profilePhotoUrl}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover object-center block"
                />
              ) : (
                <Truck className="w-6 h-6 shrink-0 relative z-10" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900 leading-tight">{vehicle.plate}</h3>
              <p className="text-sm text-gray-500 leading-snug mt-0.5">
                {vehicle.brand} {vehicle.model} &bull; {vehicle.year}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {vehicle.year === 0 || vehicle.brand === 'A definir' ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-600 border border-amber-200">
                <span className="w-1.5 h-1.5 bg-amber-400 rounded-full" />
                Pendente
              </span>
            ) : vehicle.veloeLinkedAt ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-orange-50 text-orange-600 border border-orange-200">
                Veloe
              </span>
            ) : null}
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.text}`}
            >
              <span className={`w-1.5 h-1.5 ${statusConfig.dot} rounded-full mr-1.5`} />
              {statusConfig.label}
            </span>
          </div>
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
          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="text-xs text-gray-500 mb-1">Combustível (mês)</div>
            <div className="font-semibold text-gray-900">
              {monthlyFuelCost != null && monthlyFuelCost > 0 ? formatCurrency(monthlyFuelCost) : '–'}
            </div>
          </div>
          {vehicle.createdByUser?.name && (
            <div className="bg-gray-50 p-3 rounded-lg col-span-2">
              <div className="text-xs text-gray-500 mb-1">Cadastrado por</div>
              <div className="font-semibold text-gray-900">{vehicle.createdByUser.name}</div>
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
});
