import React from 'react';
import { Vehicle, Maintenance } from '@/types/vehicle';
import { Truck, Wrench, CheckCircle, DollarSign } from 'lucide-react';
import { StatsCard } from '@/components/ui/StatsCard';

interface FleetKpiCardsProps {
  vehicles: Vehicle[];
  maintenances: Maintenance[];
  /** Custo total de combustível no mês (frota). */
  monthlyFuelCost?: number;
}

/** Valor original em reais (BRL), sem arredondamento para "Xk". */
const formatCurrencyOfficial = (value: number): string =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const FleetKpiCards: React.FC<FleetKpiCardsProps> = ({
  vehicles,
  maintenances,
  monthlyFuelCost = 0,
}) => {
  const totalVehicles = vehicles.length;
  const inMaintenance = vehicles.filter((v) => v.status === 'maintenance').length;
  const available = vehicles.filter((v) => v.status === 'active').length;

  const now = new Date();
  const monthlyMaintenanceCost = maintenances
    .filter((m) => {
      const d = new Date(m.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, m) => sum + m.totalCost, 0);

  const totalMonthlyCost = monthlyMaintenanceCost + monthlyFuelCost;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatsCard
        label="Total de Veículos"
        value={totalVehicles.toString()}
        icon={Truck}
        variant="info"
      />
      <StatsCard
        label="Em Manutenção"
        value={inMaintenance.toString()}
        icon={Wrench}
        variant="warning"
      />
      <StatsCard
        label="Disponíveis"
        value={available.toString()}
        icon={CheckCircle}
        variant="success"
      />
      <StatsCard
        label="Gastos Mensais"
        value={formatCurrencyOfficial(totalMonthlyCost)}
        icon={DollarSign}
        variant="neutral"
        change={`Manut.: ${formatCurrencyOfficial(monthlyMaintenanceCost)} · Comb.: ${formatCurrencyOfficial(monthlyFuelCost)}`}
      />
    </div>
  );
};
