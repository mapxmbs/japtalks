import React from 'react';
import { DollarSign, Gauge, BellRing, Wrench, Truck, ClipboardCheck, Clock, Fuel } from 'lucide-react';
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
        {Array.from({ length: 8 }).map((_, i) => (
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
  const fleetAvailabilityPct = summary?.fleetAvailabilityPct ?? null;
  const checklistCompletionPct = summary?.checklistCompletionPct ?? null;
  const avgMaintenanceDowntimeDays = summary?.avgMaintenanceDowntimeDays ?? null;
  const avgConsumptionDeviation = summary?.avgConsumptionDeviation ?? null;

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

      {/* Row 2 — New KPIs */}
      <StatsCard
        label="Disponibilidade da Frota"
        value={fleetAvailabilityPct !== null ? `${fleetAvailabilityPct.toFixed(1)}%` : '—'}
        icon={Truck}
        variant={
          fleetAvailabilityPct === null ? 'neutral' :
          fleetAvailabilityPct >= 85 ? 'success' :
          fleetAvailabilityPct >= 70 ? 'warning' : 'error'
        }
        change={
          fleetAvailabilityPct !== null
            ? fleetAvailabilityPct >= 85
              ? 'Acima da meta (85%)'
              : `Meta: 85% · Atual: ${fleetAvailabilityPct.toFixed(1)}%`
            : 'Sem dados'
        }
      />
      <StatsCard
        label="Checklist Concluído"
        value={checklistCompletionPct !== null ? `${checklistCompletionPct.toFixed(1)}%` : '—'}
        icon={ClipboardCheck}
        variant={
          checklistCompletionPct === null ? 'neutral' :
          checklistCompletionPct >= 80 ? 'success' :
          checklistCompletionPct >= 50 ? 'warning' : 'error'
        }
        change="Concluídos / atribuídos (geral)"
      />
      <StatsCard
        label="Tempo Médio de Parada"
        value={avgMaintenanceDowntimeDays !== null ? `${avgMaintenanceDowntimeDays.toFixed(1)} dias` : '—'}
        icon={Clock}
        variant={
          avgMaintenanceDowntimeDays === null ? 'neutral' :
          avgMaintenanceDowntimeDays <= 3 ? 'success' :
          avgMaintenanceDowntimeDays <= 7 ? 'warning' : 'error'
        }
        change="Média por manutenção no período"
      />
      <StatsCard
        label="Desvio Médio de Consumo"
        value={
          avgConsumptionDeviation !== null
            ? `${avgConsumptionDeviation >= 0 ? '+' : ''}${avgConsumptionDeviation.toFixed(1)}%`
            : '—'
        }
        icon={Fuel}
        variant={
          avgConsumptionDeviation === null ? 'neutral' :
          Math.abs(avgConsumptionDeviation) <= 5 ? 'success' :
          Math.abs(avgConsumptionDeviation) <= 15 ? 'warning' : 'error'
        }
        change={avgConsumptionDeviation !== null ? 'Desvio Veloe vs padrão esperado' : 'Requer dados Veloe'}
        trend={
          avgConsumptionDeviation !== null
            ? avgConsumptionDeviation > 5 ? 'up' : 'down'
            : undefined
        }
      />
    </div>
  );
};
