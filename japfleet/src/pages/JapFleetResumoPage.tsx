import React from 'react';
import { PageTransition } from '../components/ui/PageTransition';
import { FleetMapPreview } from '../components/resumo/FleetMapPreview';
import { ResumoKpiCards } from '../components/resumo/ResumoKpiCards';
import { MaintenanceCostChart } from '../components/resumo/MaintenanceCostChart';
import { FuelEfficiencyChart } from '../components/resumo/FuelEfficiencyChart';
import { RecentAlerts } from '../components/resumo/RecentAlerts';
import { PendenciasWidget } from '../components/resumo/PendenciasWidget';

interface JapFleetResumoPageProps {
  user: { id: string; name?: string; email?: string };
}

export const JapFleetResumoPage: React.FC<JapFleetResumoPageProps> = () => {
  return (
    <PageTransition>
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Resumo</h1>
      {/* Fleet Map Preview */}
      <FleetMapPreview />

      {/* KPI Cards */}
      <ResumoKpiCards />

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MaintenanceCostChart />
        <FuelEfficiencyChart />
      </div>

      {/* Pendências + Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PendenciasWidget />
        <RecentAlerts />
      </div>
    </div>
    </PageTransition>
  );
};
