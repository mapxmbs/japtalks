import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import {
  Truck,
  Wrench,
  Gauge,
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  FileWarning,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { vehicleApi, finesApi } from '@/services/vehicleApi';
import type { DashboardStats, FuelStats } from '@/types/vehicle';
import toast from 'react-hot-toast';

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  indicator: React.ReactNode;
  indicatorColor: string;
  indicatorIcon: LucideIcon;
  ghostIcon: LucideIcon;
  ghostColor: string;
  loading?: boolean;
  /** Rota para navegação ao clicar no card */
  to?: string;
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
  to,
}) => {
  const navigate = useNavigate();
  const handleClick = to ? () => navigate(to) : undefined;
  return (
  <div
    role={to ? 'button' : undefined}
    tabIndex={to ? 0 : undefined}
    onClick={handleClick}
    onKeyDown={to ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(to); } } : undefined}
    className={`bg-white p-4 rounded-2xl shadow-md border border-gray-200 flex flex-col justify-between h-28 relative overflow-hidden ${to ? 'cursor-pointer hover:shadow-lg hover:border-japhub-gray-dark/20 transition-all focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 focus:ring-offset-1' : ''}`}
  >
    <div className={`absolute right-1 top-1 opacity-10 pointer-events-none ${ghostColor}`} aria-hidden>
      <GhostIcon className="w-10 h-10" />
    </div>
    <div className="relative z-10 pr-12">
      <p className={clsx(DesignTokens.typography.label, 'text-japhub-gray-medium')}>{label}</p>
      {loading ? (
        <div className="mt-1 h-9 w-20 animate-pulse rounded bg-japhub-gray-light" />
      ) : (
        <h4 className={clsx(DesignTokens.typography.valueSmall, 'mt-1 text-japhub-text')}>{value}</h4>
      )}
    </div>
    {loading ? (
      <div className="relative z-10 h-4 w-32 animate-pulse rounded bg-japhub-gray-light" />
    ) : (
      <div className={clsx('relative z-10 flex flex-wrap items-start gap-2', DesignTokens.typography.bodySmall, indicatorColor, 'font-medium')}>
        <IndicatorIcon className="w-4 h-4 shrink-0 mt-0.5" />
        <span className="min-w-0">{indicator}</span>
      </div>
    )}
  </div>
  );
};

interface ResumoKpiCardsProps {
  fuelStats?: FuelStats | null;
}

export const ResumoKpiCards: React.FC<ResumoKpiCardsProps> = ({ fuelStats: externalFuelStats }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [fuelStats, setFuelStats] = useState<FuelStats | null>(externalFuelStats ?? null);
  const [loading, setLoading] = useState(true);
  const [finesSummary, setFinesSummary] = useState<{ pendingAmount: number; pendingCount: number } | null>(null);

  // Atualizar quando fuelStats vier do parent
  useEffect(() => {
    if (externalFuelStats) setFuelStats(externalFuelStats);
  }, [externalFuelStats]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        // Se fuelStats já veio do parent, não buscar de novo
        const promises: [Promise<DashboardStats>, Promise<FuelStats | null>, Promise<any>] = [
          vehicleApi.getDashboardStats(),
          externalFuelStats ? Promise.resolve(externalFuelStats) : vehicleApi.getFuelStats(),
          finesApi.getSummary().catch(() => null),
        ];
        const [dashData, fuelData, finesData] = await Promise.all(promises);
        if (!cancelled) {
          setStats(dashData);
          setFuelStats(fuelData);
          setFinesSummary(finesData);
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
  }, [externalFuelStats]);

  // Consumo médio: média simples dos veículos com dados (já filtrados de outliers pelo ranking)
  const avgKmPerLiter = (() => {
    if (!fuelStats?.vehicleRanking.length) return 0;
    const withData = fuelStats.vehicleRanking.filter(v => v.kmPerLiter !== null);
    if (withData.length === 0) return 0;
    return Math.round((withData.reduce((sum, v) => sum + v.kmPerLiter!, 0) / withData.length) * 100) / 100;
  })();

  const expenseVar = stats?.expenseVariationPercent ?? 0;
  const fmtBRL = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const manutExp = stats?.monthlyMaintenanceExpense ?? 0;
  const combExp = stats?.monthlyFuelExpense ?? 0;
  const totalExp = manutExp + combExp;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
      <KpiCard
        label="Total de Veículos"
        value={stats?.totalVehicles ?? 0}
        indicator={`${stats?.totalVehicles ?? 0} ativos`}
        indicatorColor="text-green-600"
        indicatorIcon={TrendingUp}
        ghostIcon={Truck}
        ghostColor="text-gray-800"
        loading={loading}
        to="/japfleet/fleet"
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
        to="/japfleet/maintenance"
      />
      <KpiCard
        label="Consumo Médio"
        value={
          <>
            {avgKmPerLiter.toFixed(1)}{' '}
            <span className={clsx(DesignTokens.typography.bodySmall, 'font-normal text-gray-500')}>km/L</span>
          </>
        }
        indicator={fuelStats?.vehicleRanking.length ? `${fuelStats.vehicleRanking.length} veículos analisados` : 'Sem dados'}
        indicatorColor="text-blue-500"
        indicatorIcon={TrendingUp}
        ghostIcon={Gauge}
        ghostColor="text-blue-500"
        loading={loading}
        to="/japfleet/fuel"
      />
      <KpiCard
        label="Gastos Mensais"
        value={stats?.monthlyFuelExpense != null ? fmtBRL(totalExp) : fmtBRL(manutExp)}
        indicator={
          stats?.monthlyFuelExpense != null ? (
            <span className="flex flex-col gap-0.5">
              <span>Manut.: {fmtBRL(manutExp)}</span>
              <span>Comb.: {fmtBRL(combExp)}</span>
            </span>
          ) : expenseVar >= 0 ? (
            `+${expenseVar.toFixed(1)}% vs mês anterior`
          ) : (
            `${expenseVar.toFixed(1)}% vs mês anterior`
          )
        }
        indicatorColor={stats?.monthlyFuelExpense != null ? 'text-gray-600' : expenseVar <= 0 ? 'text-green-600' : 'text-red-500'}
        indicatorIcon={stats?.monthlyFuelExpense != null ? DollarSign : expenseVar <= 0 ? CheckCircle : TrendingDown}
        ghostIcon={DollarSign}
        ghostColor="text-green-500"
        loading={loading}
        to="/japfleet/maintenance"
      />
      <KpiCard
        label="Multas Pendentes"
        value={finesSummary ? finesSummary.pendingCount : 0}
        indicator={finesSummary && finesSummary.pendingAmount > 0
          ? `${fmtBRL(finesSummary.pendingAmount)} em aberto`
          : 'Nenhuma multa pendente'}
        indicatorColor={finesSummary && finesSummary.pendingCount > 0 ? 'text-red-500' : 'text-green-600'}
        indicatorIcon={finesSummary && finesSummary.pendingCount > 0 ? AlertTriangle : CheckCircle}
        ghostIcon={FileWarning}
        ghostColor="text-red-500"
        loading={loading}
        to="/japfleet/fleet"
      />
    </div>
  );
};
