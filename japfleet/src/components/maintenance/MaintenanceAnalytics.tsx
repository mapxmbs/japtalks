import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Truck, TrendingUp, TrendingDown, PieChart, BarChart3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { vehicleApi } from '@/services/vehicleApi';
import { DashboardStats } from '@/types/vehicle';

export const MaintenanceAnalytics: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    vehicleApi
      .getDashboardStats()
      .then(setStats)
      .catch(() => {
        setStats(null);
        toast.error('Não foi possível carregar o resumo de manutenções.');
      });
  }, []);

  const criticalCount = stats?.criticalMaintenance ?? 0;
  const variationPercent = stats?.expenseVariationPercent ?? 0;
  const monthlyExpense = stats?.monthlyMaintenanceExpense ?? 0;

  const fleetSummaryText =
    criticalCount === 0
      ? 'Nenhum veículo precisa de atenção urgente.'
      : `${criticalCount} veículo${criticalCount > 1 ? 's' : ''} precisa${criticalCount > 1 ? 'm' : ''} de atenção urgente.`;

  const costDirection = variationPercent >= 0 ? 'subiram' : 'caíram';
  const absVariation = Math.abs(variationPercent).toFixed(0);
  const monthlyCostText =
    monthlyExpense === 0
      ? 'Sem registros de custo neste mês.'
      : `Os custos de manutenção ${costDirection} ${absVariation}% este mês.`;

  const CostIcon = variationPercent >= 0 ? TrendingUp : TrendingDown;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-8">
      {/* Frota de Veículos */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-card">
        <div className="flex items-center gap-2 mb-4">
          <div className="bg-gray-100 p-2 rounded-lg">
            <Truck className="w-5 h-5 text-gray-500" />
          </div>
          <h3 className="font-bold text-gray-900">Frota de Veículos</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-6 text-center text-gray-500">
          <PieChart className="w-10 h-10 mb-2 text-gray-300" />
          <p className="text-sm">{fleetSummaryText}</p>
          <Link
            to="/japfleet/fleet"
            className="mt-4 text-green-600 text-sm font-medium hover:underline"
          >
            Ver relatório de frota
          </Link>
        </div>
      </div>

      {/* Custos Mensais */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-card">
        <div className="flex items-center gap-2 mb-4">
          <div className="bg-gray-100 p-2 rounded-lg">
            <CostIcon className="w-5 h-5 text-gray-500" />
          </div>
          <h3 className="font-bold text-gray-900">Custos Mensais</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-6 text-center text-gray-500">
          <BarChart3 className="w-10 h-10 mb-2 text-gray-300" />
          <p className="text-sm">{monthlyCostText}</p>
          <Link
            to="/japfleet"
            className="mt-4 text-green-600 text-sm font-medium hover:underline"
          >
            Analisar gastos
          </Link>
        </div>
      </div>
    </div>
  );
};
