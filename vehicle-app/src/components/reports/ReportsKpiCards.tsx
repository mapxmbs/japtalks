import React from 'react';
import { DollarSign, Gauge, BellRing, Wrench, TrendingUp, TrendingDown } from 'lucide-react';
import { StatsCard } from '../ui/StatsCard';
import type { ReportsSummary } from '../../types/vehicle';

interface Props {
  summary: ReportsSummary | null;
  loading: boolean;
}

const fmtBRL = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

export const ReportsKpiCards: React.FC<Props> = ({ summary, loading }) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl p-5 shadow-card animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-3" />
            <div className="h-8 bg-gray-200 rounded w-3/4 mb-2" />
            <div className="h-3 bg-gray-100 rounded w-2/3" />
          </div>
        ))}
      </div>
    );
  }

  const totalCost = summary?.totalCost ?? 0;
  const changePercent = summary?.totalCostChangePercent ?? null;
  const avgCostPerKm = summary?.avgCostPerKm ?? null;
  const alerts = summary?.activeAlertsCount ?? 0;
  const dangerAlerts = summary?.dangerAlertsCount ?? 0;
  const maintenanceCount = summary?.maintenanceCount ?? 0;

  const changeStr =
    changePercent !== null
      ? `${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(1)}% vs período anterior`
      : undefined;
  const changeTrend =
    changePercent !== null ? (changePercent <= 0 ? 'down' : 'up') : undefined;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <StatsCard
        label="Gasto Total"
        value={fmtBRL(totalCost)}
        icon={DollarSign}
        variant="error"
        change={changeStr}
        trend={changeTrend}
      />
      <StatsCard
        label="Custo Médio / km"
        value={
          avgCostPerKm !== null
            ? `R$ ${avgCostPerKm.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}`
            : '—'
        }
        icon={Gauge}
        variant="info"
        change="Média da frota no período"
      />
      <StatsCard
        label="Alertas Ativos"
        value={String(alerts)}
        icon={BellRing}
        variant="warning"
        change={dangerAlerts > 0 ? `${dangerAlerts} crítico${dangerAlerts !== 1 ? 's' : ''}` : 'Nenhum crítico'}
        trend={dangerAlerts > 0 ? 'up' : undefined}
      />
      <StatsCard
        label="Manutenções no Período"
        value={String(maintenanceCount)}
        icon={Wrench}
        variant="neutral"
        change={
          summary
            ? `Comb.: ${fmtBRL(summary.expenseDistribution.fuel)} · Manut.: ${fmtBRL(
                summary.expenseDistribution.corrective + summary.expenseDistribution.preventive + summary.expenseDistribution.other
              )}`
            : undefined
        }
      />
    </div>
  );
};
