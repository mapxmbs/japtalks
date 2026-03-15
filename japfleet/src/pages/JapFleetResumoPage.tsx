import React, { useState, useEffect, useCallback } from 'react';
import { PageTransition } from '../components/ui/PageTransition';
import { FleetMapPreview } from '../components/resumo/FleetMapPreview';
import { ResumoKpiCards } from '../components/resumo/ResumoKpiCards';
import { MaintenanceCostChart } from '../components/resumo/MaintenanceCostChart';
import { FuelEfficiencyChart } from '../components/resumo/FuelEfficiencyChart';
import { RecentAlerts } from '../components/resumo/RecentAlerts';
import { PendenciasWidget } from '../components/resumo/PendenciasWidget';
import { Can } from '../context/PermissionContext';
import { vehicleApi } from '../services/vehicleApi';
import type { FuelStats, Alert } from '../types/vehicle';

interface JapFleetResumoPageProps {
  user: { id: string; name?: string; email?: string };
}

export const JapFleetResumoPage: React.FC<JapFleetResumoPageProps> = () => {
  const [fuelStats, setFuelStats] = useState<FuelStats | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      vehicleApi.getFuelStats().catch(() => null),
      vehicleApi.getAlerts().catch(() => []),
    ]).then(([fuel, alertsData]) => {
      if (cancelled) return;
      setFuelStats(fuel);
      setAlerts(alertsData as Alert[]);
    });
    return () => { cancelled = true; };
  }, []);

  const onAlertsChange = useCallback((updated: Alert[]) => setAlerts(updated), []);

  return (
    <PageTransition>
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Resumo</h1>

      <Can permission="vehicle.map.view">
        <FleetMapPreview />
      </Can>

      <ResumoKpiCards fuelStats={fuelStats} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Can permission="vehicle.maintenance.view">
          <MaintenanceCostChart />
        </Can>
        <Can permission="vehicle.fuel.view">
          <FuelEfficiencyChart fuelStats={fuelStats} />
        </Can>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PendenciasWidget alertCount={alerts.length} />
        <Can permission="vehicle.alerts.view">
          <RecentAlerts initialAlerts={alerts} onAlertsChange={onAlertsChange} />
        </Can>
      </div>
    </div>
    </PageTransition>
  );
};
