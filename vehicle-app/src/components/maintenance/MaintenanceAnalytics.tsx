import React from 'react';
import { Truck, TrendingUp, PieChart, BarChart3 } from 'lucide-react';
import { fleetSummaryText, monthlyCostText } from '@/data/maintenanceMockData';

export const MaintenanceAnalytics: React.FC = () => {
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
          <button className="mt-4 text-green-600 text-sm font-medium hover:underline">
            Ver relatório de frota
          </button>
        </div>
      </div>

      {/* Custos Mensais */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-card">
        <div className="flex items-center gap-2 mb-4">
          <div className="bg-gray-100 p-2 rounded-lg">
            <TrendingUp className="w-5 h-5 text-gray-500" />
          </div>
          <h3 className="font-bold text-gray-900">Custos Mensais</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-6 text-center text-gray-500">
          <BarChart3 className="w-10 h-10 mb-2 text-gray-300" />
          <p className="text-sm">{monthlyCostText}</p>
          <button className="mt-4 text-green-600 text-sm font-medium hover:underline">
            Analisar gastos
          </button>
        </div>
      </div>
    </div>
  );
};
