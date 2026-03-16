import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { vehicleApi } from '@/services/vehicleApi';
import type { FuelStats } from '@/types/vehicle';
import toast from 'react-hot-toast';

interface FuelEfficiencyChartProps {
  fuelStats?: FuelStats | null;
}

export const FuelEfficiencyChart: React.FC<FuelEfficiencyChartProps> = ({ fuelStats: externalFuelStats }) => {
  const [fuelStats, setFuelStats] = useState<FuelStats | null>(externalFuelStats ?? null);
  const [loading, setLoading] = useState(!externalFuelStats);
  const [error, setError] = useState(false);

  // Atualizar quando fuelStats vier do parent
  useEffect(() => {
    if (externalFuelStats) {
      setFuelStats(externalFuelStats);
      setLoading(false);
    }
  }, [externalFuelStats]);

  useEffect(() => {
    // Se já recebeu dados do parent, não buscar
    if (externalFuelStats) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(false);
      try {
        const data = await vehicleApi.getFuelStats();
        if (!cancelled) setFuelStats(data);
      } catch {
        if (!cancelled) {
          setFuelStats(null);
          setError(true);
          toast.error('Não foi possível carregar a eficiência de combustível.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [externalFuelStats]);

  const chartData = (fuelStats?.vehicleRanking ?? []).map((v) => ({
    name: `${v.plate}`,
    kmPerLiter: v.kmPerLiter,
  }));

  return (
    <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-semibold text-japhub-text flex items-center gap-2">
          <span className="w-2 h-6 bg-green-500 rounded-full" />
          Eficiência de Combustível da Frota
        </h3>
        <button className="text-xs font-medium text-gray-700 hover:underline">
          Ver relatório completo
        </button>
      </div>

      <div className="h-64">
        {loading ? (
          <div className="h-full w-full flex items-center justify-center">
            <div className="animate-pulse space-y-3 w-full">
              <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto" />
              <div className="h-40 bg-gray-100 rounded w-full" />
              <div className="h-4 bg-gray-200 rounded w-1/2 mx-auto" />
            </div>
          </div>
        ) : chartData.length === 0 ? (
          <div className="h-full w-full flex flex-col items-center justify-center text-gray-500 text-sm gap-1">
            {error ? (
              <>
                <span className="text-amber-600 font-medium">Erro ao carregar.</span>
                <span>Tente novamente.</span>
              </>
            ) : (
              <span>Sem dados de eficiência disponíveis</span>
            )}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="5 5" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fill: '#6B7280' }}
                axisLine={false}
                tickLine={false}
                interval={0}
                angle={-30}
                textAnchor="end"
                height={50}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#6B7280' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `${v.toFixed(1)}`}
                width={40}
              />
              <Tooltip
                formatter={(value: number | undefined) => [
                  value != null ? `${value.toFixed(1)} km/L` : '-',
                  'Eficiência',
                ]}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                labelStyle={{ color: '#6B7280' }}
              />
              <Bar
                dataKey="kmPerLiter"
                fill="#10B981"
                radius={[4, 4, 0, 0]}
                maxBarSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
