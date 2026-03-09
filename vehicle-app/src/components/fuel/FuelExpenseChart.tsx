import React, { useState, useEffect } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { Card } from '../ui/Card';
import { vehicleApi } from '../../services/vehicleApi';

interface FuelExpenseChartProps {
  vehicleId?: string;
  from?: string;
  to?: string;
}

export const FuelExpenseChart: React.FC<FuelExpenseChartProps> = ({ vehicleId, from, to }) => {
  const [chartData, setChartData] = useState<Array<{ month: string; amount: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'6m' | '12m'>('6m');

  useEffect(() => {
    vehicleApi
      .getFuelStats(vehicleId, from, to)
      .then((stats) => setChartData(stats.monthlyChart))
      .catch(() => setChartData([]))
      .finally(() => setLoading(false));
  }, [vehicleId, from, to]);

  const displayData = period === '6m' ? chartData.slice(-6) : chartData;

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

  return (
    <Card
      fillHeight
      title="Despesas de Combustível"
      icon={TrendingUp}
      headerAction={
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as '6m' | '12m')}
          className="bg-gray-50 border border-gray-200 text-xs rounded-lg px-3 py-1.5 text-gray-600 focus:ring-1 focus:ring-green-500 focus:border-green-500 cursor-pointer"
        >
          <option value="6m">Últimos 6 meses</option>
          <option value="12m">Último ano</option>
        </select>
      }
    >
      <div className="flex-1 min-h-0 w-full" style={{ minHeight: '16rem' }}>
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <div className="animate-pulse text-sm text-gray-400">Carregando dados...</div>
          </div>
        ) : displayData.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <p className="text-sm text-gray-400">Nenhum dado de combustível disponível.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={displayData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="fuelGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22C55E" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: '#6B7280' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#6B7280' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `R$${(v / 1000).toFixed(0)}k`}
                width={60}
              />
              <Tooltip
                formatter={(value: number | undefined) => [
                  value != null ? formatCurrency(value) : '-',
                  'Custo Mensal',
                ]}
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#F9FAFB',
                  fontSize: '12px',
                }}
                labelStyle={{ color: '#9CA3AF' }}
                itemStyle={{ color: '#F9FAFB' }}
              />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="#22C55E"
                strokeWidth={2}
                fill="url(#fuelGradient)"
                dot={{ r: 4, fill: '#FFFFFF', stroke: '#22C55E', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#22C55E', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Legenda */}
      <div className="mt-4 flex items-center justify-center gap-6">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-green-500" />
          <span className="text-xs text-gray-500">Custo Total (R$)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-gray-300" />
          <span className="text-xs text-gray-500">Previsão</span>
        </div>
      </div>
    </Card>
  );
};
