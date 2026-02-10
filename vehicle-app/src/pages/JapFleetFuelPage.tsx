import React, { useState, useEffect } from 'react';
import { getToken } from '@japhub/shared';
import { apiUrl } from '@japhub/shared';
import { Plus, FileDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../components/ui/Button';
import { FuelKpiCards } from '../components/fuel/FuelKpiCards';
import { FuelExpenseChart } from '../components/fuel/FuelExpenseChart';
import { FuelVehicleConsumption } from '../components/fuel/FuelVehicleConsumption';
import { FuelHistoryTable } from '../components/fuel/FuelHistoryTable';

interface FuelEntryRow {
  id: string;
  refuelDate: string;
  liters: number;
  amount: number;
  odometerKm?: number;
  stationName?: string;
  vehicle?: { plate: string; brand: string; model: string };
}

export const JapFleetFuelPage: React.FC = () => {
  const [entries, setEntries] = useState<FuelEntryRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEntries = async () => {
      try {
        const token = getToken();
        const res = await fetch(apiUrl.fuelEntries.list('limit=100'), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Erro ao carregar');
        const json = await res.json();
        setEntries(json.data ?? []);
      } catch (e: any) {
        toast.error(e?.message || 'Erro ao carregar abastecimentos');
        setEntries([]);
      } finally {
        setLoading(false);
      }
    };
    fetchEntries();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-japhub-black">
            Visão Geral de Abastecimento
          </h1>
          <p className="text-japhub-gray-medium mt-1">
            Dados consolidados dos últimos 30 dias
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" icon={FileDown}>
            Exportar Relatório
          </Button>
          <Button variant="success" icon={Plus}>
            Novo Abastecimento
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <FuelKpiCards />

      {/* Chart + Vehicle Consumption */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <FuelExpenseChart />
        </div>
        <div className="lg:col-span-1">
          <FuelVehicleConsumption />
        </div>
      </div>

      {/* History Table */}
      <FuelHistoryTable entries={entries} loading={loading} />
    </div>
  );
};
