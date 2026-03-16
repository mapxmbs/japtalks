import React from 'react';
import { Vehicle, Maintenance } from '@/types/vehicle';
import { DollarSign, Wrench, CheckCircle, Shield } from 'lucide-react';
import { StatsCard } from '@/components/ui/StatsCard';

interface MaintenanceKpiCardsProps {
  vehicles: Vehicle[];
  maintenances: Maintenance[];
}

export const MaintenanceKpiCards: React.FC<MaintenanceKpiCardsProps> = ({
  vehicles,
  maintenances,
}) => {
  const totalCost = maintenances.reduce((sum, m) => sum + m.totalCost, 0);
  const totalMaintenances = maintenances.length;
  const activeVehicles = vehicles.filter((v) => v.status === 'active').length;
  const maintenancesWithWarranty = maintenances.filter((m) => {
    if (!m.warrantyExpiry) return false;
    return new Date(m.warrantyExpiry) > new Date();
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatsCard
        label="Total Gasto"
        value={totalCost.toLocaleString('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        })}
        icon={DollarSign}
        variant="error"
      />
      <StatsCard
        label="Manutenções"
        value={totalMaintenances.toString()}
        icon={Wrench}
        variant="info"
      />
      <StatsCard
        label="Veículos Ativos"
        value={activeVehicles.toString()}
        icon={CheckCircle}
        variant="success"
      />
      <StatsCard
        label="Em Garantia"
        value={maintenancesWithWarranty.length.toString()}
        icon={Shield}
        variant="neutral"
      />
    </div>
  );
};
