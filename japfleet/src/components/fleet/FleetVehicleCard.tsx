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
      return { label: 'Ativo', bg: 'bg-japhub-gray-light', text: 'text-japhub-text', dot: 'bg-japhub-gray-dark' };
    case 'maintenance':
      return { label: 'Manutenção', bg: 'bg-japhub-gray-light', text: 'text-japhub-gray-dark', dot: 'bg-japhub-gray-medium' };
    case 'inactive':
      return { label: 'Inativo', bg: 'bg-japhub-gray-light', text: 'text-japhub-gray-medium', dot: 'bg-japhub-gray-medium' };
    default:
      return { label: status, bg: 'bg-japhub-gray-light', text: 'text-japhub-gray-medium', dot: 'bg-japhub-gray-medium' };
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
    <div className="bg-white rounded-2xl border border-gray-200 shadow-md hover:shadow-lg transition-shadow flex flex-col">
      <div className="p-5 flex-1">
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-start gap-3 min-h-0">
            <div className="w-12 h-12 min-w-[3rem] min-h-[3rem] rounded-xl overflow-hidden shrink-0 relative bg-japhub-gray-light flex items-center justify-center text-japhub-gray-dark">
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
              <h3 className="text-lg font-bold text-japhub-text leading-tight">{vehicle.plate}</h3>
              <p className="text-sm text-japhub-gray-medium leading-snug mt-0.5">
                {vehicle.brand} {vehicle.model} &bull; {vehicle.year}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {vehicle.year === 0 || vehicle.brand === 'A definir' ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-japhub-gray-light text-japhub-gray-dark border border-gray-200">
                <span className="w-1.5 h-1.5 bg-japhub-gray-medium rounded-full" />
                Pendente
              </span>
            ) : vehicle.veloeLinkedAt ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-japhub-gray-light text-japhub-gray-dark border border-gray-200">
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
        <div className="grid grid-cols-2 gap-3 my-4">
          <div className="bg-japhub-gray-light/80 p-3 rounded-xl border border-gray-200/80">
            <div className="text-xs text-japhub-gray-medium mb-1">Quilometragem</div>
            <div className="font-semibold text-japhub-text">
              {vehicle.currentMileage.toLocaleString('pt-BR')} km
            </div>
          </div>
          <div className="bg-japhub-gray-light/80 p-3 rounded-xl border border-gray-200/80">
            <div className="text-xs text-japhub-gray-medium mb-1">Última Revisão</div>
            <div className="font-semibold text-japhub-text">{lastRevisionText}</div>
          </div>
          <div className="bg-japhub-gray-light/80 p-3 rounded-xl border border-gray-200/80">
            <div className="text-xs text-japhub-gray-medium mb-1">Combustível (mês)</div>
            <div className="font-semibold text-japhub-text">
              {monthlyFuelCost != null && monthlyFuelCost > 0 ? formatCurrency(monthlyFuelCost) : '–'}
            </div>
          </div>
          {vehicle.createdByUser?.name && (
            <div className="bg-japhub-gray-light/80 p-3 rounded-xl col-span-2 border border-gray-200/80">
              <div className="text-xs text-japhub-gray-medium mb-1">Cadastrado por</div>
              <div className="font-semibold text-japhub-text">{vehicle.createdByUser.name}</div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 p-3 rounded-b-2xl flex items-center justify-between gap-3 bg-japhub-gray-light/30">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => vehicle?.id && onViewDetails?.(vehicle)}
            className="text-sm font-medium text-japhub-gray-dark hover:text-japhub-text transition"
          >
            Ver Detalhes
          </button>
          <button
            type="button"
            onClick={() => vehicle?.id && onNewLog?.(vehicle)}
            className="text-sm font-medium text-japhub-gray-dark hover:text-japhub-text transition flex items-center gap-1.5"
          >
            <FileEdit className="w-3.5 h-3.5 text-japhub-gray-medium" aria-hidden />
            Registrar Manutenção
          </button>
        </div>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="p-1.5 text-japhub-gray-medium hover:text-japhub-text hover:bg-japhub-gray-light rounded-lg transition"
            title="Editar veículo"
          >
            <Pencil className="w-4 h-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
});
