import React, { useState, useEffect } from 'react';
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
import { vehicleApi } from '@/services/vehicleApi';
import type { DashboardStats, FuelStats } from '@/types/vehicle';
import toast from 'react-hot-toast';

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  indicator: string;
  indicatorColor: string;
  indicatorIcon: LucideIcon;
  ghostIcon: LucideIcon;
  ghostColor: string;
  loading?: boolean;
}

const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  indicator,
  indicatorColor,
  indicatorIcon: IndicatorIcon,
  ghostIcon: GhostIcon,
  ghostColor,
  loading,
}) => (
  <div className="bg-white p-6 rounded-xl shadow-card border border-gray-200 flex flex-col justify-between h-32 relative overflow-hidden">
    <div className={`absolute right-0 top-0 p-4 opacity-10 ${ghostColor}`}>
      <GhostIcon className="w-16 h-16" />
    </div>
    <div className="relative z-10">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      {loading ? (
        <div className="h-9 w-20 bg-gray-200 animate-pulse rounded mt-1" />
      ) : (
        <h4 className="text-3xl font-bold text-gray-900 mt-1">{value}</h4>
      )}
    </div>
    {loading ? (
      <div className="h-4 w-32 bg-gray-100 animate-pulse rounded relative z-10" />
    ) : (
      <div className={`flex items-center gap-1 text-xs font-medium ${indicatorColor} relative z-10`}>
        <IndicatorIcon className="w-4 h-4" />
        <span>{indicator}</span>
      </div>
    )}
  </div>
);

export const ResumoKpiCards: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [fuelStats, setFuelStats] = useState<FuelStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const [dashData, fuelData] = await Promise.all([
          vehicleApi.getDashboardStats(),
          vehicleApi.getFuelStats(),
        ]);
        if (!cancelled) {
          setStats(dashData);
          setFuelStats(fuelData);
        }
      } catch {
        if (!cancelled) {
          setStats({ totalVehicles: 0, inMaintenance: 0, criticalMaintenance: 0, monthlyMaintenanceExpense: 0, expenseVariationPercent: 0 });
          setFuelStats(null);
          toast.error('Não foi possível carregar os indicadores do resumo.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const avgKmPerLiter = fuelStats && fuelStats.vehicleRanking.length > 0
    ? fuelStats.vehicleRanking.reduce((sum, v) => sum + v.kmPerLiter, 0) / fuelStats.vehicleRanking.length
    : 0;

  const expenseVar = stats?.expenseVariationPercent ?? 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <KpiCard
        label="Total de Veículos"
        value={stats?.totalVehicles ?? 0}
        indicator={`${stats?.totalVehicles ?? 0} ativos`}
        indicatorColor="text-green-600"
        indicatorIcon={TrendingUp}
        ghostIcon={Truck}
        ghostColor="text-gray-800"
        loading={loading}
      />
      <KpiCard
        label="Em Manutenção"
        value={stats?.inMaintenance ?? 0}
        indicator={`${stats?.criticalMaintenance ?? 0} críticos`}
        indicatorColor="text-yellow-600"
        indicatorIcon={AlertTriangle}
        ghostIcon={Wrench}
        ghostColor="text-yellow-500"
        loading={loading}
      />
      <KpiCard
        label="Consumo Médio"
        value={
          <>
            {avgKmPerLiter.toFixed(1)}{' '}
            <span className="text-sm font-normal text-gray-500">km/L</span>
          </>
        }
        indicator={fuelStats?.vehicleRanking.length ? `${fuelStats.vehicleRanking.length} veículos analisados` : 'Sem dados'}
        indicatorColor="text-blue-500"
        indicatorIcon={TrendingUp}
        ghostIcon={Gauge}
        ghostColor="text-blue-500"
        loading={loading}
      />
      <KpiCard
        label="Gastos Mensais"
        value={`R$ ${((stats?.monthlyMaintenanceExpense ?? 0) / 1000).toFixed(0)}k`}
        indicator={
          expenseVar >= 0
            ? `+${expenseVar.toFixed(1)}% vs mês anterior`
            : `${expenseVar.toFixed(1)}% vs mês anterior`
        }
        indicatorColor={expenseVar <= 0 ? 'text-green-600' : 'text-red-500'}
        indicatorIcon={expenseVar <= 0 ? CheckCircle : TrendingDown}
        ghostIcon={DollarSign}
        ghostColor="text-green-500"
        loading={loading}
      />
    </div>
  );
};
