import React from 'react';
import {
  Truck,
  Wrench,
  Gauge,
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { mockResumoKpis } from '../../data/resumoMockData';

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  indicator: string;
  indicatorColor: string;
  indicatorIcon: LucideIcon;
  ghostIcon: LucideIcon;
  ghostColor: string;
}

const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  indicator,
  indicatorColor,
  indicatorIcon: IndicatorIcon,
  ghostIcon: GhostIcon,
  ghostColor,
}) => (
  <div className="bg-white p-6 rounded-xl shadow-card border border-gray-200 flex flex-col justify-between h-32 relative overflow-hidden">
    <div className={`absolute right-0 top-0 p-4 opacity-10 ${ghostColor}`}>
      <GhostIcon className="w-16 h-16" />
    </div>
    <div className="relative z-10">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <h4 className="text-3xl font-bold text-gray-900 mt-1">{value}</h4>
    </div>
    <div className={`flex items-center gap-1 text-xs font-medium ${indicatorColor} relative z-10`}>
      <IndicatorIcon className="w-4 h-4" />
      <span>{indicator}</span>
    </div>
  </div>
);

export const ResumoKpiCards: React.FC = () => {
  const kpi = mockResumoKpis;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <KpiCard
        label="Total de Veículos"
        value={kpi.totalVehicles}
        indicator={`+${kpi.newVehiclesThisMonth} novos este mês`}
        indicatorColor="text-green-600"
        indicatorIcon={TrendingUp}
        ghostIcon={Truck}
        ghostColor="text-gray-800"
      />
      <KpiCard
        label="Em Manutenção"
        value={kpi.inMaintenance}
        indicator={`${kpi.criticalMaintenance} críticos`}
        indicatorColor="text-yellow-600"
        indicatorIcon={AlertTriangle}
        ghostIcon={Wrench}
        ghostColor="text-yellow-500"
      />
      <KpiCard
        label="Consumo Médio"
        value={
          <>
            {kpi.avgConsumption}{' '}
            <span className="text-sm font-normal text-gray-500">km/L</span>
          </>
        }
        indicator={`${kpi.consumptionChange}% vs mês anterior`}
        indicatorColor="text-red-500"
        indicatorIcon={TrendingDown}
        ghostIcon={Gauge}
        ghostColor="text-blue-500"
      />
      <KpiCard
        label="Gastos Mensais"
        value={`R$ ${(kpi.monthlyExpense / 1000).toFixed(0)}k`}
        indicator="Dentro do orçamento"
        indicatorColor="text-green-600"
        indicatorIcon={CheckCircle}
        ghostIcon={DollarSign}
        ghostColor="text-green-500"
      />
    </div>
  );
};
