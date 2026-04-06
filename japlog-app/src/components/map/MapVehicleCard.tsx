import React from 'react';
import { Vehicle } from '@/types/vehicle';
import { MapPin, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export interface LocationItem {
  id: string;
  vehicleId: string;
  lat: number;
  lng: number;
  recordedAt: string;
  vehicle?: { plate: string; brand: string; model: string };
}

interface MapVehicleCardProps {
  vehicle: Vehicle;
  location?: LocationItem;
  isSelected: boolean;
  onClick: () => void;
}

const getStatusDot = (status: Vehicle['status']) => {
  switch (status) {
    case 'active':
      return 'bg-green-500';
    case 'maintenance':
      return 'bg-red-500';
    case 'inactive':
      return 'bg-yellow-500';
    default:
      return 'bg-zinc-500';
  }
};

const getStatusBadge = (status: Vehicle['status']) => {
  switch (status) {
    case 'active':
      return { label: 'Ativo', bg: 'bg-green-100', text: 'text-green-700' };
    case 'maintenance':
      return { label: 'Manutenção', bg: 'bg-red-100', text: 'text-red-700' };
    case 'inactive':
      return { label: 'Parado', bg: 'bg-yellow-100', text: 'text-yellow-700' };
    default:
      return { label: status, bg: 'bg-zinc-100', text: 'text-zinc-700' };
  }
};

export const MapVehicleCard: React.FC<MapVehicleCardProps> = ({
  vehicle,
  location,
  isSelected,
  onClick,
}) => {
  const dotColor = getStatusDot(vehicle.status);
  const badge = getStatusBadge(vehicle.status);

  const timeAgo = location
    ? formatDistanceToNow(new Date(location.recordedAt), { addSuffix: true, locale: ptBR })
    : null;

  return (
    <div
      onClick={onClick}
      className={`p-3 bg-white border rounded-lg shadow-sm cursor-pointer hover:border-green-500 transition-colors ${
        isSelected ? 'border-green-500 shadow-card' : 'border-zinc-200'
      } ${vehicle.status === 'inactive' ? 'opacity-75' : ''}`}
    >
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${dotColor} ${vehicle.status === 'active' ? 'animate-pulse' : ''}`} />
          <span className="font-semibold text-sm text-zinc-900">{vehicle.plate}</span>
        </div>
        <span className={`text-xs ${badge.bg} ${badge.text} px-2 py-0.5 rounded font-medium`}>
          {badge.label}
        </span>
      </div>

      <div className="flex items-center gap-2 mb-1">
        <MapPin className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
        <span className="text-xs text-zinc-500 truncate">
          {location
            ? `${Number(location.lat).toFixed(4)}, ${Number(location.lng).toFixed(4)}`
            : 'Sem localização'}
        </span>
      </div>

      {timeAgo && (
        <div className="flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
          <span className="text-xs text-zinc-500">{timeAgo}</span>
        </div>
      )}
    </div>
  );
};
