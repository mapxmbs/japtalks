import React, { useState, useEffect } from 'react';
import { DollarSign, Fuel, Zap, Droplets } from 'lucide-react';
import { StatsCard } from '../ui/StatsCard';
import { vehicleApi } from '../../services/vehicleApi';
import type { FuelStats } from '../../types/vehicle';

export const FuelKpiCards: React.FC = () => {
  const [stats, setStats] = useState<FuelStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    vehicleApi
      .getFuelStats()
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl p-5 shadow-card animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-24 mb-3" />
            <div className="h-8 bg-gray-200 rounded w-32" />
          </div>
        ))}
      </div>
    );
  }

  const totalSpentMonth = stats?.totalSpentMonth ?? 0;
  const totalSpentPreviousMonth = stats?.totalSpentPreviousMonth ?? 0;
  const totalVolumeMonth = stats?.totalVolumeMonth ?? 0;

  const spentChange =
    totalSpentPreviousMonth > 0
      ? Math.round(((totalSpentMonth - totalSpentPreviousMonth) / totalSpentPreviousMonth) * 100)
      : 0;

  const spentTrend: 'up' | 'down' | undefined =
    spentChange > 0 ? 'up' : spentChange < 0 ? 'down' : undefined;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatsCard
        label="Gasto Total (Mês)"
        value={`R$ ${totalSpentMonth.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
        icon={DollarSign}
        variant="error"
        change={
          totalSpentPreviousMonth > 0
            ? `${spentChange >= 0 ? '+' : ''}${spentChange}% vs mês anterior`
            : undefined
        }
        trend={spentTrend}
      />
      <StatsCard
        label="Volume Total (Mês)"
        value={`${totalVolumeMonth.toLocaleString('pt-BR')} L`}
        icon={Droplets}
        variant="info"
      />
      <StatsCard
        label="Abastecimentos"
        value={`${stats?.count ?? 0}`}
        icon={Fuel}
        variant="warning"
        change={`R$ ${(stats?.totalAmount ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} total geral`}
      />

      {/* Card Veloe - Integração */}
      <div className="bg-gradient-to-br from-indigo-50 to-white rounded-xl p-5 shadow-card border border-indigo-100 relative overflow-hidden group">
        <div className="absolute right-0 top-0 p-3 opacity-10 group-hover:opacity-20 transition">
          <Zap className="w-16 h-16 text-indigo-500" />
        </div>
        <div className="relative z-10">
          <p className="text-sm font-bold text-indigo-600 flex items-center gap-1.5">
            Integração Veloe
          </p>
          <p className="text-lg font-bold text-gray-900 mt-1">Em breve</p>
          <p className="text-xs text-gray-500 mt-1 mb-3">Sincronização automática em desenvolvimento.</p>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-gray-400" />
            </span>
            <span className="text-xs font-medium text-gray-500">Indisponível</span>
          </div>
        </div>
      </div>
    </div>
  );
};
