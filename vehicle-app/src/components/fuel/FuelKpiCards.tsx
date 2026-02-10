import React from 'react';
import { DollarSign, Gauge, Fuel, Zap } from 'lucide-react';
import { StatsCard } from '../ui/StatsCard';
import { mockFuelKpis } from '../../data/fuelMockData';

export const FuelKpiCards: React.FC = () => {
  const kpi = mockFuelKpis;
  const spentChange = Math.round(
    ((kpi.totalSpentMonth - kpi.totalSpentPreviousMonth) / kpi.totalSpentPreviousMonth) * 100
  );
  const consumptionDiff = (kpi.averageConsumption - kpi.previousAverageConsumption).toFixed(1);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatsCard
        label="Gasto Total (Mês)"
        value={`R$ ${kpi.totalSpentMonth.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
        icon={DollarSign}
        variant="error"
        change={`+${spentChange}% vs mês anterior`}
        trend="up"
      />
      <StatsCard
        label="Média Consumo"
        value={`${kpi.averageConsumption} km/L`}
        icon={Gauge}
        variant="info"
        change={`+${consumptionDiff} km/L melhoria`}
        trend="up"
      />
      <StatsCard
        label="Volume Total"
        value={`${kpi.totalVolume.toLocaleString('pt-BR')} L`}
        icon={Fuel}
        variant="warning"
        change={`${kpi.predominantFuel} predominante`}
      />

      {/* Card Veloe Go - custom, fiel ao sketch */}
      <div className="bg-gradient-to-br from-indigo-50 to-white rounded-xl p-5 shadow-card border border-indigo-100 relative overflow-hidden group">
        <div className="absolute right-0 top-0 p-3 opacity-10 group-hover:opacity-20 transition">
          <Zap className="w-16 h-16 text-indigo-500" />
        </div>
        <div className="relative z-10">
          <p className="text-sm font-bold text-indigo-600 flex items-center gap-1.5">
            Veloe Go
            <span className="bg-indigo-100 text-indigo-700 text-[10px] px-1.5 py-0.5 rounded uppercase font-bold">
              Beta
            </span>
          </p>
          <p className="text-lg font-bold text-gray-900 mt-1">Conexão Ativa</p>
          <p className="text-xs text-gray-500 mt-1 mb-3">Sincronização automática habilitada.</p>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
            </span>
            <span className="text-xs font-medium text-green-600">Online</span>
          </div>
        </div>
      </div>
    </div>
  );
};
